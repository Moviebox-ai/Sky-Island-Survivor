declare module 'playwright' {
  interface BrowserContextLike { newPage(): Promise<any>; close(): Promise<void>; }
  interface BrowserLike { newContext(options?: any): Promise<BrowserContextLike>; close(): Promise<void>; }
  interface ChromiumLike { launch(options?: { headless?: boolean }): Promise<BrowserLike>; }
  export const chromium: ChromiumLike;
}
