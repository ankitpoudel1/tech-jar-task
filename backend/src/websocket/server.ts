import WebSocket from 'ws';
import { WebSocketMessage } from '../types';

export class WebSocketServer {
  private wss: WebSocket.Server;
  private clients: Set<WebSocket> = new Set();

  constructor(port: number) {
    this.wss = new WebSocket.Server({ port });
    this.setupServer();
  }

  private setupServer(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      console.log('New WebSocket connection established');
      this.clients.add(ws);

      ws.on('message', (message: WebSocket.RawData) => {
        try {
          const data = JSON.parse(message.toString());
          this.handleMessage(ws, data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
          ws.send(JSON.stringify({
            type: 'error',
            data: { message: 'Invalid message format' },
            timestamp: new Date()
          }));
        }
      });

      ws.on('close', () => {
        console.log('WebSocket connection closed');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.clients.delete(ws);
      });

      ws.send(JSON.stringify({
        type: 'connection',
        data: { message: 'Connected to crypto dashboard' },
        timestamp: new Date()
      }));
    });

    console.log(`WebSocket server running on port ${this.wss.options.port}`);
  }

  private handleMessage(ws: WebSocket, data: any): void {
    switch (data.type) {
      case 'subscribe':
        ws.send(JSON.stringify({
          type: 'subscription',
          data: { message: 'Subscribed to updates' },
          timestamp: new Date()
        }));
        break;
      case 'ping':
        ws.send(JSON.stringify({
          type: 'pong',
          data: { message: 'pong' },
          timestamp: new Date()
        }));
        break;
      default:
        ws.send(JSON.stringify({
          type: 'error',
          data: { message: 'Unknown message type' },
          timestamp: new Date()
        }));
    }
  }

  broadcastUpdate(message: WebSocketMessage): void {
    const messageString = JSON.stringify(message);
    
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageString);
      } else {
        this.clients.delete(client);
      }
    });
  }

  broadcastToUser(userId: string, message: WebSocketMessage): void {
    const messageString = JSON.stringify(message);
    
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(messageString);
      }
    });
  }

  getClientCount(): number {
    return this.clients.size;
  }

  close(): void {
    this.wss.close();
  }
} 