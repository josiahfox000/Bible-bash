// Direct phone-to-TV link (WebRTC data channel) for quick punches. If it can't connect, Firebase carries the controls instead.
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
const gathered = (pc) =>
  new Promise((res) => {
    if (pc.iceGatheringState === 'complete') return res();
    const t = setTimeout(res, 2500);
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') {
        clearTimeout(t);
        res();
      }
    });
  });
export function phoneLink({ sendOffer, onAnswer, onState }) {
  let pc,
    dc,
    id = 0,
    timer,
    open = false,
    tries = 0;
  const set = (o) => {
    if (o !== open) {
      open = o;
      onState?.(o);
    }
  };
  async function dial() {
    clearTimeout(timer);
    try {
      pc?.close();
    } catch {
      /* already closed */
    }
    set(false);
    if (++tries > 6 || !window.RTCPeerConnection) return;
    const my = (id = Date.now());
    try {
      pc = new RTCPeerConnection(ICE);
      const me = pc;
      dc = pc.createDataChannel('pad', { ordered: false, maxRetransmits: 0 });
      dc.onopen = () => {
        if (me === pc) {
          tries = 0;
          set(true);
        }
      };
      dc.onclose = () => {
        if (me === pc) {
          set(false);
          timer = setTimeout(dial, 1500);
        }
      };
      await pc.setLocalDescription(await pc.createOffer());
      await gathered(pc);
      if (me !== pc) return;
      sendOffer({ id: my, sdp: pc.localDescription.sdp });
      timer = setTimeout(
        () => {
          if (!open && me === pc) dial();
        },
        9000 + tries * 4000,
      );
    } catch {
      timer = setTimeout(dial, 5000);
    }
  }
  onAnswer(async (a) => {
    if (a && a.id === id && pc?.signalingState === 'have-local-offer')
      try {
        await pc.setRemoteDescription({ type: 'answer', sdp: a.sdp });
      } catch {
        /* retry timer handles it */
      }
  });
  dial();
  return {
    send(str) {
      if (open && dc.readyState === 'open') {
        try {
          dc.send(str);
          return true;
        } catch {
          return false;
        }
      }
      return false;
    },
    isOpen: () => open,
    redial() {
      tries = 0;
      dial();
    },
  };
}
export function tvLinks({ sendAnswer, onData }) {
  const pcs = {},
    seen = {};
  return {
    async offer(pid, o) {
      if (!o || !o.id || seen[pid] === o.id || !window.RTCPeerConnection) return;
      seen[pid] = o.id;
      try {
        pcs[pid]?.close();
      } catch {
        /* already closed */
      }
      try {
        const pc = (pcs[pid] = new RTCPeerConnection(ICE));
        pc.ondatachannel = ({ channel }) => {
          channel.onmessage = (e) => onData(pid, e.data);
        };
        await pc.setRemoteDescription({ type: 'offer', sdp: o.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        await gathered(pc);
        sendAnswer(pid, { id: o.id, sdp: pc.localDescription.sdp });
      } catch (e) {
        console.warn('direct link failed, using Firebase', e.message);
      }
    },
    live: () => Object.values(pcs).filter((p) => p.connectionState === 'connected').length,
  };
}
