import { WebSocketServer } from '../websocket/server';
export declare class AlertMonitor {
    private wsServer;
    constructor(wsServer: WebSocketServer);
    checkAlerts(): Promise<void>;
    private getActiveAlerts;
    private shouldTriggerAlert;
    private triggerAlert;
    private generateAlertMessage;
}
//# sourceMappingURL=alertMonitor.d.ts.map