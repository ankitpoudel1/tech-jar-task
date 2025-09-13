import { CryptoCurrency, ScrapedCryptoData } from '../types';
export declare class CryptoScraper {
    private baseUrl;
    private apiUrl;
    private isScrapingInProgress;
    constructor();
    getScrapingStatus(): boolean;
    scrapeTop200Cryptos(): Promise<ScrapedCryptoData[]>;
    private parseNumberWithSuffix;
    scrapeAndSave(): Promise<CryptoCurrency[]>;
}
//# sourceMappingURL=scraper.d.ts.map