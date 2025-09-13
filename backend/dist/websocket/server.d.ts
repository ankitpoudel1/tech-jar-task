import { WebSocketMessage } from '../types';
export declare class WebSocketServer {
    private wss;
    private clients;
    constructor(port: number);
    private setupServer;
    private handleMessage;
    broadcastUpdate(message: WebSocketMessage): void;
    broadcastToUser(userId: string, message: WebSocketMessage): void;
    getClientCount(): number;
    close(): void;
}
//# sourceMappingURL=server.d.ts.map