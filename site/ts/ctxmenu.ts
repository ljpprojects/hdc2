export class ContextMenu<Ctx = void> {
  public readonly elements: HTMLElement[] = [];
  public readonly radius: number = 15; // In vmins
  public readonly menuId: string;
  private menuElement: HTMLMenuElement;
  private _isVisible = false;
  private positionTable;
  protected currentCtx: Ctx | null = null;

  constructor(elements: HTMLElement[], menuId: string, radius: number = 10) {
    this.elements = elements;
    this.radius = radius;
    this.menuId = menuId;

    this.menuElement = document.createElement("menu");
    this.menuElement.id = menuId;
    this.menuElement.replaceChildren(...elements);

    const vmin = Math.min(window.innerWidth, window.innerHeight) / 100;
    const radiusPx = vmin * radius;

    // Each element gets 45 degrees
    // 1 = (0, r)
    // 2 = (q, q)
    // 3 = (r, 0)
    // 4 = (q, -q)
    // 5 = (0, -r)
    // 6 = (-q, -q)
    // 7 = (-r, 0)
    // 8 = (-q, q)
    const q = radiusPx * Math.sin(45);
    this.positionTable = [
      [0, radiusPx],
      [q, q],
      [radiusPx, 0],
      [q, -q],
      [0, -radiusPx],
      [-q, -q],
      [-radiusPx, 0],
      [-q, q]
    ];
  }

  /**
   * Make the menu visible
   * @param cursor The point the cursor is located at
   * @param n How many context menu items to show, or 0 for all of them.
   */
  public showMenu([cx, cy]: [number, number], ctx: Ctx, n: number = -1) {
    this.currentCtx = ctx;

    for (const [i, el] of this.elements.entries()) {
      if (n > 0 && i >= n) {
        console.log("Hiding el", i, n, n > 0, n > 0 && i >= n)
        el.style.display = "none";
        continue;
      }

      el.style.display = "block";

      let [dx, dy] = this.positionTable[i];
      const rect = el.getBoundingClientRect();

      console.log(dx, dy)

      // Adjust dx and dy so that they are relative to the top/left edge of the
      // element, not the centre
      dx -= rect.width / 2;
      dy -= rect.height / 2;

      // Move the element so that its centre is at cursor + delta
      el.style.left = `${cx + dx}px`;
      el.style.top = `${cy + dy}px`;
    }

    document.body.appendChild(this.menuElement);
    this._isVisible = true;
  }

  public hideMenu() {
    if (!this._isVisible) return;
    document.body.removeChild(this.menuElement);
    this._isVisible = false;
  }

  /**
   * Toggle the menu's visibility
   * @param cursor Point of the cursor
   * @param n How many context menu items to show, or 0 for all of them.
   * @returns New visibility status of the menu
   */
  public toggleMenu([cx, cy]: [number, number], ctx: Ctx, n: number = -1) {
    if (this._isVisible) this.hideMenu();
    else this.showMenu([cx, cy], ctx, n);

    return this._isVisible;
  }

  get ctx(): Ctx | null {
    return this.currentCtx;
  }

  get isVisible(): boolean {
    return this._isVisible
  }
}
