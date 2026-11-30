// A thin PeerJS wrapper (spec 2026-11-20, 5.4; up to three guests since 2026-11-24): a host's room and the guests'
// links to it, ordered JSON messages through PeerJS's free cloud signalling. Every received message passes decodeMessage; a bad one is counted and dropped.
import Peer, { type DataConnection, type PeerOptions } from "peerjs";
import { decodeMessage, type NetMessage } from "./protocol";
import type { SignalServer } from "./signal";

export interface PeerLink {
  send(m: NetMessage): void;
  onMessage(cb: (m: NetMessage) => void): void;
  onClose(cb: (reason: string) => void): void;
  close(): void;
  /** Messages dropped because they were malformed or unknown. */
  readonly rejected: number;
}

/**
 * STUN and TURN servers for the WebRTC link (2026-11-30: guests hung on "Joining room" when the direct link failed).
 * PeerJS's own TURN servers come first; a STUN list from several providers and the Open Relay TURN (public test
 * credentials, not a secret) are added so a link behind a strict NAT still finds a way.
 */
export const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
  { urls: "stun:stun1.l.google.com:19302" },
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: ["turn:eu-0.turn.peerjs.com:3478", "turn:us-0.turn.peerjs.com:3478"], username: "peerjs", credential: "peerjsp" },
  {
    urls: [
      "turn:openrelay.metered.ca:80",
      "turn:openrelay.metered.ca:443",
      "turn:openrelay.metered.ca:443?transport=tcp",
      // TLS on 443 looks like HTTPS: the one way through many company firewalls (Petr 2026-11-30: the work network
      // failed, the phone joined)
      "turns:openrelay.metered.ca:443?transport=tcp",
    ],
    username: "openrelayproject",
    credential: "openrelayproject",
  },
];

/** A guest gives up on a room whose data channel did not open within this time. */
export const JOIN_TIMEOUT_MS = 20_000;

function peerOptions(signal: SignalServer | null): PeerOptions {
  const config = { iceServers: ICE_SERVERS };
  return signal === null ? { config } : { host: signal.host, port: signal.port, secure: signal.secure, path: "/", config };
}

const CONNECT_OPTIONS = { reliable: true, serialization: "json" } as const;

function readable(err: unknown): string {
  const type = (err as { type?: string } | null)?.type;
  if (type === "unavailable-id") return "This room code is taken; host again for a new one.";
  if (type === "peer-unavailable") return "No room with this code (the host may have left).";
  if (type === "network" || type === "server-error" || type === "socket-error") {
    return "Cannot reach the PeerJS signalling server.";
  }
  if (type === "browser-incompatible") return "This browser does not support WebRTC data channels.";
  return err instanceof Error ? err.message : String(err);
}

/** One data connection as a link; `onFinish` runs once when it closes or fails (a guest destroys his Peer there). */
function wrap(peer: Peer, conn: DataConnection, onFinish: () => void): PeerLink {
  let messageCb: (m: NetMessage) => void = () => {};
  let closeCb: (reason: string) => void = () => {};
  let closed = false;
  const state = { rejected: 0 };
  const finish = (reason: string): void => {
    if (closed) return;
    closed = true;
    closeCb(reason);
    onFinish();
  };
  conn.on("data", (data) => {
    const m = decodeMessage(data);
    if (m === null) {
      state.rejected++;
      return;
    }
    messageCb(m);
  });
  conn.on("close", () => finish("the connection closed"));
  conn.on("error", (err) => finish(readable(err)));
  peer.on("error", (err) => finish(readable(err)));
  return {
    send(m) {
      if (!closed && conn.open) conn.send(m);
    },
    onMessage(cb) {
      messageCb = cb;
    },
    onClose(cb) {
      closeCb = cb;
    },
    close() {
      if (closed) return;
      if (conn.open) conn.send({ t: "bye" } satisfies NetMessage);
      closed = true;
      // let "bye" leave before the channel goes
      setTimeout(() => {
        conn.close();
        onFinish();
      }, 200);
    },
    get rejected() {
      return state.rejected;
    },
  };
}

/** A host's open room. */
export interface Room {
  /** Turns away every later guest (the run started). */
  lock(): void;
  /** Closes the room and every guest link. */
  close(): void;
}

/**
 * Opens room `code`; resolves once the code is registered. Every guest whose data channel opens is given to
 * `onGuest` (the caller refuses one too many, so he can be told why); after `lock()` a new one is closed at once.
 * A guest link that closes does not close the room.
 */
export function openRoom(code: string, signal: SignalServer | null, onGuest: (link: PeerLink) => void): Promise<Room> {
  return new Promise((resolve, reject) => {
    const peer = new Peer(code, peerOptions(signal));
    let open = false;
    let locked = false;
    peer.on("disconnected", () => {
      // losing the signalling server does not break open data channels; nothing to do
    });
    peer.on("error", (err) => {
      if (!open) {
        peer.destroy();
        reject(new Error(readable(err)));
      }
    });
    peer.on("open", () => {
      open = true;
      resolve({
        lock() {
          locked = true;
        },
        close() {
          locked = true;
          setTimeout(() => peer.destroy(), 300);
        },
      });
    });
    peer.on("connection", (conn) => {
      conn.on("open", () => {
        if (locked) {
          conn.close();
          return;
        }
        onGuest(wrap(peer, conn, () => {}));
      });
    });
  });
}

/**
 * Joins room `code`. Rejects when the signalling server or the room cannot be reached, when the WebRTC link fails, and
 * after JOIN_TIMEOUT_MS without an open data channel (before, the lobby said "Joining room" for ever).
 */
export function joinRoom(code: string, signal: SignalServer | null = null, timeoutMs = JOIN_TIMEOUT_MS): Promise<PeerLink> {
  return new Promise((resolve, reject) => {
    const peer = new Peer(peerOptions(signal));
    let settled = false;
    let signalled = false;
    const fail = (message: string): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      peer.destroy();
      reject(new Error(message));
    };
    const timer = setTimeout(() => fail(signalled ? NO_LINK : NO_SIGNAL), timeoutMs);
    peer.on("error", (err) => fail(readable(err)));
    peer.on("open", () => {
      signalled = true;
      const conn = peer.connect(code, CONNECT_OPTIONS);
      conn.on("error", (err) => fail(readable(err)));
      conn.on("iceStateChanged", (state) => {
        if (state === "failed") fail(NO_LINK);
      });
      conn.on("open", () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(wrap(peer, conn, () => peer.destroy()));
      });
    });
  });
}

const NO_LINK = "Could not connect to the host: the network between you blocks a direct link. Try again, or another " +
  "network (for example a phone hotspot); the host can also host a new room.";
const NO_SIGNAL = "Cannot reach the PeerJS signalling server; try again in a minute.";
