import qrcode from "qrcode-generator";
import { appURL } from "../../packages/core/app-address";

const symbol = qrcode(0, "M");
symbol.addData(appURL, "Byte");
symbol.make();
const quiet = 4;
const side = symbol.getModuleCount();

export function qrSize(target: number) {
  return (
    (side + 2 * quiet) * Math.max(1, Math.floor(target / (side + 2 * quiet)))
  );
}

export function drawAppQR(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
) {
  const step = size / (side + 2 * quiet);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = "#091d25";
  for (let row = 0; row < side; row++)
    for (let col = 0; col < side; col++)
      if (symbol.isDark(row, col))
        ctx.fillRect(
          x + (quiet + col) * step,
          y + (quiet + row) * step,
          step,
          step,
        );
}
