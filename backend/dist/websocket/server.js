"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebSocketServer = void 0;
const ws_1 = __importDefault(require("ws"));
class WebSocketServer {
    constructor(port) {
        this.clients = new Set();
        this.wss = new ws_1.default.Server({ port });
        this.setupServer();
    }
    setupServer() {
        this.wss.on('connection', (ws) => {
            console.log('New WebSocket connection established');
            this.clients.add(ws);
            ws.on('message', (message) => {
                try {
                    const data = JSON.parse(message.toString());
                    this.handleMessage(ws, data);
                }
                catch (error) {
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
    handleMessage(ws, data) {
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
    broadcastUpdate(message) {
        const messageString = JSON.stringify(message);
        this.clients.forEach((client) => {
            if (client.readyState === ws_1.default.OPEN) {
                client.send(messageString);
            }
            else {
                this.clients.delete(client);
            }
        });
    }
    broadcastToUser(userId, message) {
        const messageString = JSON.stringify(message);
        this.clients.forEach((client) => {
            if (client.readyState === ws_1.default.OPEN) {
                client.send(messageString);
            }
        });
    }
    getClientCount() {
        return this.clients.size;
    }
    close() {
        this.wss.close();
    }
}
exports.WebSocketServer = WebSocketServer;
//# sourceMappingURL=server.js.map