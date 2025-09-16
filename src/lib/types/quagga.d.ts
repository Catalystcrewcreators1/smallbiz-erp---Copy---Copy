declare module 'quagga' {
  interface QuaggaJSResultObject {
    codeResult: {
      code: string;
      format: string;
    };
  }

  interface QuaggaJSInitConfig {
    inputStream: {
      name?: string;
      type?: string;
      target?: HTMLElement | string;
      constraints?: {
        width?: number;
        height?: number;
        facingMode?: string;
      };
    };
    decoder?: {
      readers?: string[];
    };
    locate?: boolean;
    locator?: {
      patchSize?: string;
      halfSample?: boolean;
    };
  }

  function init(
    config: QuaggaJSInitConfig,
    callback?: (err: any) => void
  ): Promise<void>;
  function start(): void;
  function stop(): void;
  function onDetected(callback: (data: QuaggaJSResultObject) => void): void;

  export default {
    init,
    start,
    stop,
    onDetected
  };
}