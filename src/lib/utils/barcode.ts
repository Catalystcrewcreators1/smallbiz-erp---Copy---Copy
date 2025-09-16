// Lazy-loaded reference to Quagga to avoid evaluating it at app startup
// Some versions of 'quagga' can throw `glMatrixArrayType is not defined` when eagerly imported.
let QuaggaRef: any | null = null;

export class BarcodeScanner {
  private static isScanning = false;

  /**
   * Start barcode scanning
   */
  static async startScanning(
    onSuccess: (code: string) => void,
    onError: (error: string) => void
  ): Promise<void> {
    if (this.isScanning) {
      onError('Scanner is already running');
      return;
    }

    try {
      // Lazy import Quagga at runtime to prevent global side-effects on initial page load
      if (!QuaggaRef) {
        const mod = await import(/* @vite-ignore */ 'quagga');
        QuaggaRef = (mod as any).default || (mod as any);
      }

      this.isScanning = true;

      await QuaggaRef.init({
        inputStream: {
          name: "Live",
          type: "LiveStream",
          target: document.querySelector('#barcode-scanner') || document.body,
          constraints: {
            width: 640,
            height: 480,
            facingMode: "environment"
          }
        },
        decoder: {
          readers: [
            "code_128_reader",
            "ean_reader",
            "ean_8_reader",
            "code_39_reader",
            "code_39_vin_reader",
            "codabar_reader",
            "upc_reader",
            "upc_e_reader",
            "i2of5_reader"
          ]
        },
        locate: true,
        locator: {
          patchSize: "medium",
          halfSample: true
        }
      }, (err: any) => {
        if (err) {
          this.isScanning = false;
          onError(err.message || 'Failed to initialize scanner');
          return;
        }
        QuaggaRef.start();
      });

      QuaggaRef.onDetected((data: any) => {
        const code = data?.codeResult?.code;
        this.stopScanning();
        if (code) onSuccess(code);
        else onError('Failed to read barcode');
      });

    } catch (error: any) {
      this.isScanning = false;
      onError(error?.message || 'Failed to initialize scanner');
    }
  }

  /**
   * Stop barcode scanning
   */
  static stopScanning(): void {
    try {
      if (this.isScanning && QuaggaRef) {
        QuaggaRef.stop();
      }
    } finally {
      this.isScanning = false;
    }
  }

  /**
   * Generate barcode image
   */
  static generateBarcode(code: string, _format: string = 'CODE128'): string {
    // This would use a barcode generation library like jsbarcode
    // For now, return a placeholder
    return `data:image/svg+xml;base64,${btoa(`
      <svg width="200" height="100" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="100" fill="white"/>
        <text x="100" y="50" text-anchor="middle" font-family="monospace">${code}</text>
      </svg>
    `)}`;
  }
}
