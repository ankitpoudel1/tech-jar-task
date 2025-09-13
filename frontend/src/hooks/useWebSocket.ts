import { useEffect, useRef, useState } from 'react';
import type { WebSocketMessage } from '../types';

interface UseWebSocketOptions {
  url: string;
  onMessage?: (message: WebSocketMessage) => void;
  onError?: (error: Event) => void;
  onOpen?: () => void;
  onClose?: () => void;
  reconnectInterval?: number;
  maxReconnectAttempts?: number;
}

export const useWebSocket = (options: UseWebSocketOptions) => {
  const {
    url,
    onMessage,
    onError,
    onOpen,
    onClose,
    reconnectInterval = 5000,
    maxReconnectAttempts = 10
  } = options;

  const ws = useRef<WebSocket | null>(null);
  const reconnectAttempts = useRef(0);
  const reconnectTimer = useRef<NodeJS.Timeout | null>(null);
  const isUnmounted = useRef(false);
  
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');

  const connect = () => {
    if (isUnmounted.current) return;
    
    try {
      // Don't show connecting immediately to prevent flashing
      if (reconnectAttempts.current === 0) {
        setConnectionStatus('connecting');
      }
      
      ws.current = new WebSocket(url);

      ws.current.onopen = () => {
        if (isUnmounted.current) return;
        
        setIsConnected(true);
        setConnectionStatus('connected');
        reconnectAttempts.current = 0;
        
        // Send a heartbeat to maintain connection
        if (ws.current?.readyState === WebSocket.OPEN) {
          ws.current.send(JSON.stringify({ type: 'ping' }));
        }
        
        onOpen?.();
      };

      ws.current.onmessage = (event) => {
        if (isUnmounted.current) return;
        
        try {
          const data = JSON.parse(event.data);
          
          // Handle heartbeat responses
          if (data.type === 'pong') {
            return;
          }
          
          // Cast to WebSocketMessage for typed messages
          const message: WebSocketMessage = data;
          onMessage?.(message);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
          // Don't treat parse errors as fatal
        }
      };

      ws.current.onclose = (event) => {
        if (isUnmounted.current) return;
        
        setIsConnected(false);
        
        // Only set to disconnected if it was a clean close or we've exceeded attempts
        if (event.wasClean || reconnectAttempts.current >= maxReconnectAttempts) {
          setConnectionStatus('disconnected');
        }
        
        onClose?.();

        // Only attempt reconnection if not a clean close and under max attempts
        if (!event.wasClean && reconnectAttempts.current < maxReconnectAttempts && !isUnmounted.current) {
          reconnectTimer.current = setTimeout(() => {
            if (!isUnmounted.current) {
              reconnectAttempts.current++;
              console.log(`WebSocket reconnection attempt ${reconnectAttempts.current}/${maxReconnectAttempts}`);
              connect();
            }
          }, reconnectInterval);
        }
      };

      ws.current.onerror = (error) => {
        if (isUnmounted.current) return;
        
        console.error('WebSocket error:', error);
        
        // Only set error status if we haven't been trying to reconnect
        if (reconnectAttempts.current === 0) {
          setConnectionStatus('error');
        }
        
        // Don't call onError for every reconnection attempt
        if (reconnectAttempts.current <= 1) {
          onError?.(error);
        }
      };
    } catch (error) {
      if (isUnmounted.current) return;
      
      console.error('WebSocket connection error:', error);
      setConnectionStatus('error');
    }
  };

  const disconnect = () => {
    isUnmounted.current = true;
    
    if (reconnectTimer.current) {
      clearTimeout(reconnectTimer.current);
      reconnectTimer.current = null;
    }
    
    if (ws.current) {
      ws.current.close(1000, 'Component unmounting');
      ws.current = null;
    }
    
    setIsConnected(false);
    setConnectionStatus('disconnected');
  };

  const sendMessage = (message: any) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify(message));
      return true;
    }
    return false;
  };

  // Set up heartbeat to keep connection alive
  useEffect(() => {
    if (!isConnected) return;
    
    const heartbeat = setInterval(() => {
      if (ws.current?.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 30000); // Send heartbeat every 30 seconds
    
    return () => clearInterval(heartbeat);
  }, [isConnected]);

  useEffect(() => {
    isUnmounted.current = false;
    
    // Add a small delay before connecting to prevent flash
    const connectTimer = setTimeout(() => {
      if (!isUnmounted.current) {
        connect();
      }
    }, 100);

    return () => {
      clearTimeout(connectTimer);
      disconnect();
    };
  }, [url]);

  return {
    isConnected,
    connectionStatus,
    sendMessage,
    disconnect,
    reconnect: connect,
    socket: ws.current,
  };
}; 