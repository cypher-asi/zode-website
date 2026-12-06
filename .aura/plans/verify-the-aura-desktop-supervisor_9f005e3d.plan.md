---
name: Verify the Aura desktop supervisor
overview: This check only reads things and changes nothing. It confirms the Aura desktop supervisor is alive and watching the app running now, and that it has restarted the app after a 5-minute freeze before. It also lists the weak spots found, each with a suggested fix. The build step is a quick re-check of the live state, then the report to COO1.
created_at: 2026-12-05T03:58:46Z
author: 4fa29a97c80e0e51a4a6b2a8caff8b5cd3e6b97fdea2c12a266d08a35a3dfcd4
machine: local
todos:
- id: recheck
  content: Re-check that the supervisor and app processes are alive, the latest heartbeat, any stall records, and journal rotation
  status: completed
- id: report
  content: 'Send COO1 the report: the result, the evidence, and each problem with its fix'
  status: completed
---

# Verify the Aura desktop supervisor

This check only reads things and changes nothing. It confirms the Aura desktop supervisor is alive and watching the app running now, and that it has restarted the app after a 5-minute freeze before. It also lists the weak spots found, each with a suggested fix. The build step is a quick re-check of the live state, then the report to COO1.

## Todos

- [x] Re-check that the supervisor and app processes are alive, the latest heartbeat, any stall records, and journal rotation
- [x] Send COO1 the report: the result, the evidence, and each problem with its fix

<!-- end of generated header: edit below -->

## What was checked

The investigation is done, using only read-only commands: the process table, `/proc`, `~/.aura/logs/swarm.jsonl`, the rotated `aura.log.*` files, and the source in `/home/n3o/code/aura-harness/repos/aura-harness`. That source is checked out at HEAD `6ac6d3ceb`, and the supervisor and watchdog files have no local edits. Nothing in zode-website or in the Aura checkout gets changed, and nothing gets shipped. The build step only re-checks the live state and then sends the report.

## How the supervisor works (from the source)

- `crates/surface/aura-desktop/src/supervise.rs`: running `aura` starts itself again as a child process and stays behind as a one-thread parent. It waits on that child, waking on SIGCHLD and also checking every 250 ms. It restarts the child after a crash (a panic, a fatal signal or SIGKILL) and after exit code 75 ("froze"). The pause before a restart starts at 2 s and doubles with each crash, up to 60 s, and it allows at most 5 restarts in 10 minutes. A child that dies within 20 s of starting is not restarted. SIGTERM, SIGINT, SIGHUP and exit code 0 count as quitting, so the supervisor ends too.
- `crates/surface/aura-app/src/app_log/watchdog.rs`: the freeze check runs inside the app, on a thread named `aura-watchdog` that looks every 5 s. A stall means the tokio heartbeat or one event loop event stuck for 60 s or more, or the loop idle for 180 s or more. If a stall reaches `RESTART_AFTER = 5 * 60` s, the watchdog writes `stall_restart` and exits with code 75. That constant has not changed since it was added in `231fef575`.
- `event_loop/programmed/supervisor.rs` and `programmed/mod.rs`: the status panel comes from the app's own environment variables plus the last 256 KiB of the journal, read once when the app starts. "State running" is hard-coded whenever `AURA_SUPERVISED` is set.

## Evidence it is working

- **It is watching the app running now.** Process 1667030, `target/debug/aura`, is the supervisor: one thread, sleeping, about 30 MB of memory. It is the parent of process 1679716, the app, which has 60 threads including `aura-watchdog`. The journal's `app_start` record shows pid 1679716 at 03:32:16Z (22:32 local). The binary's file time is 22:32:15. The process itself started at 22:30:11, which fits a build step that then ran the new binary with exec. That explains the panel's "Started 22:32". Because the supervisor waits on its own child, it cannot be watching the wrong process.
- **The liveness checks are passing.** Since the app started there have been 25 heartbeats, 60 to 62 s apart, with the latest at 03:57:21Z. Nothing is stuck (`in_flight` is null) and there are no `stall` or `watchdog_failed` records. The slowest single event was 4.8 s, far below the 60 s stall mark.
- **The freeze threshold really is 5 minutes, and a restart has worked.** On 2026-12-04 a stall was recorded at 23:08:55Z. At 23:12:55Z came `stall_restart` with `stuck_s` 301 and exit 75. The supervisor then wrote `app_restart` ("froze", 2 s pause, one crash in the last 10 minutes), and the new app started at 23:12:58Z.
- `app_gave_up` "it ended as it started" appears 7 times, each from a separate supervisor. These were launches that exited with code 1 within 0 s while another app was already running. That is the intended "don't restart a launch that fails" behaviour, not a fault.

## Problems found, with suggested fixes

- **The watchdog itself got blocked once (high).** On 2026-12-04 at 01:40:47Z the app began shutting down and hung. The heartbeat stopped, but no `stall` record appeared at 60 s and no restart at 300 s. `stall_restart` only came at 02:00:52Z with `stuck_s` 1205, 3 ms after the shutdown moved on ("Blocking work was still running at exit"). Meanwhile the user tried to launch Aura 5 times and every launch was refused. The 6 s hard limit on quitting (`2243281af`, merged later that day) makes this kind of hang less likely. But the watchdog is still exposed: it takes shared locks (the journal's, `LOOP`, `BEAT`) before it acts, and `restart()` only sets up its SIGKILL backstop after writing the record. Fix: set up the kill timer before writing the record, make the watchdog's reads lock-free or `try_lock`, and add the supervisor-side check described next.
- **The supervisor can't notice a freeze on its own (medium).** It only notices the child exiting, so a stopped app (SIGSTOP), an app stuck in an uninterruptible kernel wait, or an app whose watchdog is blocked is never restarted. Fix: the app writes a heartbeat to a pipe or a timestamp file, and the supervisor SIGKILLs the app (a crash, so it restarts) after about 5 minutes plus a grace period with no beat.
- **The panel can't tell whether the supervisor is still alive (medium).** "State running" is fixed from an environment variable set at launch. If the supervisor dies, the app keeps running unsupervised, the panel still says running, and nothing brings the supervisor back. Fix: check that the parent process is still alive (getppid or a pidfd) and show "stopped" when it is not. Optionally, have the app warn when it has lost its parent.
- **The app is tied to a terminal (low, by design).** The supervisor and the app share process group 1667030 in the foreground of a terminal. Closing that terminal (SIGHUP) or pressing Ctrl+C there ends both, with no restart. Fix: start it detached, using `setsid`, a desktop launcher or a systemd user unit.
- **An app the user closes can be reopened (low).** If quitting hangs for 5 minutes, the watchdog exits with 75 and the supervisor treats that as a freeze and starts the app again. Fix: once shutdown has begun, the watchdog should exit with 0 or a distinct code.
- **Crash restarts have never happened in practice (info).** All the evidence is from a freeze restart. The crash path is covered only by unit tests in `supervise.rs`.
- **The journal is about to rotate for the first time (low).** It is at 10.47 MB of its 10 MiB (10.49 MB) limit. The supervisor (`record_in`) and the app each keep their own size count, so near the limit records can end up split across `swarm.jsonl` and `.1`. Anyone reading only `swarm.jsonl` will also lose the earlier restart history. Fix: have the supervisor append without ever rotating, or check the file's real size before rotating.
- **Noisy warnings (low).** The "stall sweep" event takes about 1 s every minute, so `aura.log` gets a WARN every minute, which hides real warnings. Fix: make the sweep faster or raise that warning's threshold.

## A safe live test isn't possible here

A second supervised instance would compete with the real one for the single-instance lock and the cloud runner claims, so no throwaway test was run. A live test is left to the user:

- **Crash test:** `kill -SEGV 1679716`. You should see an `app_restart` record ("crashed (signal 11)", 2 s pause), a new `app_start`, and the panel reading "Watching; started the app again once". Do not use `kill -TERM`, which counts as quitting.
- **Freeze test:** `kill -STOP` does not work, because it also stops the watchdog, which is the second problem above. A real freeze test needs a hidden developer command that blocks the event loop for more than 5 minutes. You should then see `stall` at about 60 s, `stall_restart` at about 300 s, and `app_restart` "froze".

## Build step

Right before reporting, re-check that processes 1667030 and 1679716 are still alive and still parent and child, that the latest heartbeat is recent, and whether the journal has rotated cleanly. Then send COO1 the short report: the result in plain words first, then the evidence and the problem list above.
