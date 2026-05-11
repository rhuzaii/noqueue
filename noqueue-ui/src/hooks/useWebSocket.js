import { useEffect, useRef, useState, useCallback } from 'react';

const WS_URL = import.meta.env?.VITE_WS_URL || `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws/queue`;

export function useQueueWebSocket(queueId, onUpdate) {
  const wsRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState(null);

  const connect = useCallback(() => {
    if (!queueId) return;
    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnected(true);
        setError(null);
        ws.send(JSON.stringify({ type: 'SUBSCRIBE_QUEUE', queueId }));
      };

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'QUEUE_STATE_UPDATE' && onUpdate) {
            onUpdate(msg);
          }
        } catch { /* ignore malformed */ }
      };

      ws.onerror = () => setError('WebSocket connection error');
      ws.onclose = () => {
        setConnected(false);
        // Reconnect after 3 seconds
        setTimeout(connect, 3000);
      };
    } catch (e) {
      setError(e.message);
    }
  }, [queueId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.onclose = null; // prevent reconnect on unmount
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { connected, error };
}
