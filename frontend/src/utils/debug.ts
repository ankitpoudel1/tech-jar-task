import { DEBUG_CONFIG } from '../constants/app';

export const createDebugLogger = (namespace: string) => {
  const isEnabled = DEBUG_CONFIG.ENABLED;
  const prefix = `${DEBUG_CONFIG.PREFIX} [${namespace}]`;

  return {
    log: (message: string, data?: any) => {
      if (isEnabled) {
        console.log(`${prefix} ${message}`, data);
      }
    },
    warn: (message: string, data?: any) => {
      if (isEnabled) {
        console.warn(`${prefix} ${message}`, data);
      }
    },
    error: (message: string, data?: any) => {
      if (isEnabled) {
        console.error(`${prefix} ${message}`, data);
      }
    },
    group: (label: string) => {
      if (isEnabled) {
        console.group(`${prefix} ${label}`);
      }
    },
    groupEnd: () => {
      if (isEnabled) {
        console.groupEnd();
      }
    },
  };
}; 