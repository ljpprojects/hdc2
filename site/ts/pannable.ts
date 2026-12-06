// Implement panning through some container's view, is this a weird way of doing
// it? (probably)

export interface PannableOpts {
  /**
   * The object to listen for interactions on. Defaults to the same element as
   * the one we manipulate for pan/zoom. This should usually be set to something
   * other than the default.
   */
  interact?: HTMLElement | null | undefined,

  /**
   * How much to zoom per pixel of scrolling. Defaults to 0.01.
   */
  zoomRate?: number | null | undefined,
};

export class Pannable {
  public readonly zoomRate: number;
  protected el: HTMLElement;
  protected interact: HTMLElement;
  protected _zoom: number = 1;
  protected _pan: [number, number] = [0, 0];
  protected pointers: Map<number, {
    pos: [number, number];
    pannable: Pannable;
  }> = new Map();

  constructor(el: HTMLElement, opts?: PannableOpts) {
    this.el = el;
    this.interact = opts?.interact ?? el;
    this.zoomRate = opts?.zoomRate ?? 0.01;

    this.interact.addEventListener("pointerdown", (e) => {
      if (e.buttons === 2) return; // Don't bother with right clicks
      this.pointers.set(e.pointerId, { pos: [e.clientX, e.clientY], pannable: this });
      this.interact.setPointerCapture(e.pointerId);
    });

    this.interact.addEventListener("pointerup", (e) => {
      this.pointers.delete(e.pointerId);
      this.interact.releasePointerCapture(e.pointerId);
    });

    this.interact.addEventListener("pointercancel", (e) => {
      this.pointers.delete(e.pointerId);
      this.interact.releasePointerCapture(e.pointerId);
    });

    this.interact.addEventListener("wheel", (e) => {
      e.preventDefault();

      const b = this.interact.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;

      this.zoomAnchored(this._zoom + e.deltaY * this.zoomRate, [x, y]);
    });

    this.interact.addEventListener("pointermove", (e) => {
      if (!this.interact.hasPointerCapture(e.pointerId)) return;

      const pointer = this.pointers.get(e.pointerId);
      if (pointer == null) return; // Pointer is not down

      pointer.pos = [e.clientX, e.clientY];

      // If there are more than 2 pointers this gesture is unsupported
      if (this.pointers.size > 2) return;

      if (this.pointers.size == 1 && e.buttons == 1) {
        this.pan = [this._pan[0] + e.movementX, this._pan[1] + e.movementY];
      } else if (this.pointers.size == 2 && e.buttons == 1) {
        // TODO: zoom via multitouch gesture
      }
    });
  }

  public get zoom() {
    return this._zoom;
  }

  public get pan() {
    return this._pan;
  }

  public set pan([x, y]: [number, number]) {
    this._pan[0] = x;
    this._pan[1] = y;
    this.el.style.left = `${this._pan[0]}px`;
    this.el.style.top = `${this._pan[1]}px`;
  }

  public zoomAnchored(z: number, cursorRel: [number, number]) {
    if (z < 0.01) return;

    const oldZoom = this._zoom;
    this._zoom = z;

    const r = z / oldZoom;
    const [x, y] = cursorRel;

    this.pan = [x - (x - this._pan[0]) * r, y - (y - this._pan[1]) * r];
    this.el.style.scale = this._zoom.toString();
  }
}

type PositionRange = {
  s: [number, number],
  e: [number, number]
};

export interface Chunk {
  r: PositionRange;
  es: HTMLElement[];
  loaded: boolean;
}

enum Qmask {
  None = 0,
  Top = 1,
  Bottom = 2,
  VCentre = Qmask.Top | Qmask.Bottom,
  Left = 4,
  Right = 8,
  HCentre = Qmask.Left | Qmask.Right,
  F_Unload = 16, // Yields the chunks to unload
};

// For a given qmask, returns the offset from the start of the current chunk to
// the start of the chunks to load (in units of chunk dimensions)
// If you read other code written by me (ESPECIALLY HOT DOG CLICKER, THE FIRST
// GAME) the use of tables is a reocurring pattern
const CHUNK_OFFSET_TABLE: { [q: number]: [number, number][] } = {
  [Qmask.Bottom | Qmask.Left]: [
    [-1, 0], // chunk to the left
    [-1, 1], // chunk to the bottom left
    [0, 1], // chunk to the bottom
  ],

  [Qmask.Bottom | Qmask.Right]: [
    [1, 0], // chunk to the right
    [1, 1], // chunk to the bottom right
    [0, 1], // chunk to the bottom
  ],

  [Qmask.Top | Qmask.Left]: [
    [-1, 0], // chunk to the left
    [-1, -1], // chunk to the top left
    [0, -1], // chunk to the top
  ],

  [Qmask.Top | Qmask.Right]: [
    [1, 0], // chunk to the right
    [1, -1], // chunk to the top right
    [0, -1], // chunk to the top
  ],

  [Qmask.Bottom | Qmask.HCentre]: [
    [-1, 0], // chunk to the left
    [-1, 1], // chunk to the bottom left
    [1, 0], // chunk to the right
    [1, 1], // chunk to the bottom right
    [0, 1], // chunk to the bottom
  ],

  [Qmask.Top | Qmask.HCentre]: [
    [-1, 0], // chunk to the left
    [-1, -1], // chunk to the top left
    [1, 0], // chunk to the right
    [1, -1], // chunk to the top right
    [0, -1], // chunk to the top
  ],

  [Qmask.VCentre | Qmask.Left]: [
    [-1, 0], // chunk to the left
    [-1, 1], // chunk to the bottom left
    [-1, -1], // chunk to the top left
    [0, -1], // chunk to the top
    [0, 1], // chunk to the bottom
  ],

  [Qmask.VCentre | Qmask.Right]: [
    [1, 0], // chunk to the right
    [1, 1], // chunk to the bottom right
    [1, -1], // chunk to the top right
    [0, -1], // chunk to the top
    [0, 1], // chunk to the bottom
  ],

  [Qmask.VCentre | Qmask.HCentre]: [
    [1, 0], // chunk to the right
    [1, 1], // chunk to the bottom right
    [1, -1], // chunk to the top right
    [-1, 0], // chunk to the left
    [-1, 1], // chunk to the bottom left
    [-1, -1], // chunk to the top left
    [0, -1], // chunk to the top
    [0, 1], // chunk to the bottom
  ],

  [Qmask.Bottom | Qmask.Left | Qmask.F_Unload]: [
    [1, 0], // chunk to the right
    [1, 1], // chunk to the bottom right
    [1, -1], // chunk to the top right
    [-1, -1], // chunk to the top left
    [0, -1], // chunk to the top
  ],

  [Qmask.Bottom | Qmask.Right | Qmask.F_Unload]: [
    [1, -1], // chunk to the top right
    [-1, 0], // chunk to the left
    [-1, 1], // chunk to the bottom left
    [-1, -1], // chunk to the top left
    [0, -1], // chunk to the top
  ],

  [Qmask.Top | Qmask.Left | Qmask.F_Unload]: [
    [1, 0], // chunk to the right
    [1, 1], // chunk to the bottom right
    [1, -1], // chunk to the top right
    [-1, 1], // chunk to the bottom left
    [0, 1], // chunk to the bottom
  ],

  [Qmask.Top | Qmask.Right | Qmask.F_Unload]: [
    [1, 1], // chunk to the bottom right
    [-1, 0], // chunk to the left
    [-1, 1], // chunk to the bottom left
    [-1, -1], // chunk to the top left
    [0, 1], // chunk to the bottom
  ],

  [Qmask.Bottom | Qmask.HCentre | Qmask.F_Unload]: [
    [1, -1], // chunk to the top right
    [-1, -1], // chunk to the top left
    [0, -1], // chunk to the top
  ],

  [Qmask.Top | Qmask.HCentre | Qmask.F_Unload]: [
    [1, 1], // chunk to the bottom right
    [-1, 1], // chunk to the bottom left
    [0, 1], // chunk to the bottom
  ],

  [Qmask.VCentre | Qmask.Left | Qmask.F_Unload]: [
    [1, 0], // chunk to the right
    [1, 1], // chunk to the bottom right
    [1, -1], // chunk to the top right
  ],

  [Qmask.VCentre | Qmask.Right | Qmask.F_Unload]: [
    [-1, 0], // chunk to the left
    [-1, 1], // chunk to the bottom left
    [-1, -1], // chunk to the top left
  ],

  [Qmask.VCentre | Qmask.HCentre | Qmask.F_Unload]: [],
};

// One would jump to say that this is incredibly inefficient, so riddle me this:
// Why does it run smoothly on an old-ass Lenovo Yoga 310?
export class ChunkedPannable extends Pannable {
  private chunks: Chunk[] = [];
  private _chunkWidth: number;
  private _chunkHeight: number;

  constructor(
    el: HTMLElement,
    opts?: PannableOpts,
  ) {
    super(el, opts);

    el.replaceChildren();

    this._chunkWidth = this.interact.clientWidth * 3;
    this._chunkHeight = this.interact.clientHeight * 3;
  }

  // Override the pan setter so it loads/unloads chunks
  public override set pan(p: [number, number]) {
    // TODO: account for zoom when loading chunks somehow

    // p is relative to the top-left edge of the view area, we need to get the
    // centre of the viewable space
    // -p is the top left edge of that space

    const vx = (-p[0] + this.interact.clientWidth / 2) / this._zoom;
    const vy = (-p[1] + this.interact.clientHeight / 2) / this._zoom;

    const x = Math.trunc(vx / this._chunkWidth) * this._chunkWidth;
    const y = Math.trunc(vy / this._chunkHeight) * this._chunkHeight;
    const r: PositionRange = {
      s: [x, y],
      e: [x + this._chunkWidth, y + this._chunkHeight]
    };

    super.pan = p;

    const rx = vx % this._chunkWidth;
    const ry = vy % this._chunkHeight;

    const [centreX, centreY] = [x + this._chunkWidth / 2, y + this._chunkHeight / 2];

    // Bitmask of quadrants the point is contained in
    let qmask: Qmask = Qmask.None;

    if (centreX - rx > 0) {
      qmask |= Qmask.Left; // left of centre
    } else if (centreX - rx < 0) {
      qmask |= Qmask.Right; // right of centre
    } else {
      qmask |= Qmask.HCentre; // centre
    }

    if (centreY - ry > 0) {
      qmask |= Qmask.Top; // above centre
    } else if (centreY - ry < 0) {
      qmask |= Qmask.Bottom; // below centre
    } else {
      qmask |= Qmask.VCentre;
    }

    this.unloadAllChunks();

    this.loadChunk(r); // Always load the chunk p is in

    // Use qmask as an index to a table of chunks to load
    const loadedChunks = CHUNK_OFFSET_TABLE[qmask];
    for (const [cx, cy] of loadedChunks) {
      const sx = x + cx * this._chunkWidth;
      const sy = y + cy * this._chunkHeight;

      const ex = sx + this._chunkWidth;
      const ey = sy + this._chunkHeight;

      this.loadChunk({ s: [sx, sy], e: [ex, ey] });
    }
  }

  get loadedChunks() {
    return this.chunks.filter((c) => c.loaded);
  }

  get chunkWidth() {
    return this._chunkWidth;
  }

  get chunkHeight() {
    return this._chunkHeight;
  }

  protected rangeEq(l: PositionRange, r: PositionRange): boolean {
    return r.s[0] === l.s[0] && r.s[1] === l.s[1]
      && r.e[0] === l.e[0] && r.e[1] === l.e[1];
  }

  protected lookupChunk(hr: PositionRange): Chunk | null {
    for (const c of this.chunks) {
      if (this.rangeEq(c.r, hr)) {
        return c;
      }
    }

    return null;
  }

  public removeElementsInChunkWhere(pos: [number, number], f: (e: HTMLElement) => boolean) {
    console.trace("REMOVING ELEMENTS!!!");

    const x = Math.trunc(pos[0] / this._chunkWidth) * this._chunkWidth;
    const y = Math.trunc(pos[1] / this._chunkHeight) * this._chunkHeight;
    const r: PositionRange = {
      s: [x, y],
      e: [x + this._chunkWidth, y + this._chunkHeight]
    };

    const c = this.lookupChunk(r);
    if (c == null) return false;

    let p = c.es.length;

    // If f(e) is true then the element will be removed
    c.es = c.es.filter(e => !f(e));

    return p !== c.es.length;
  }

  public insertElement(el: HTMLElement, pos: [number, number], loadChunk: boolean = false) {
    const x = Math.trunc(pos[0] / this._chunkWidth) * this._chunkWidth;
    const y = Math.trunc(pos[1] / this._chunkHeight) * this._chunkHeight;
    const r: PositionRange = {
      s: [x, y],
      e: [x + this._chunkWidth, y + this._chunkHeight]
    };

    const c = this.lookupChunk(r);
    if (c != null) {
      c.es.push(el);
      if (loadChunk) this.loadChunk(r);
      return;
    }

    // If we are here we need to create that chunk

    this.chunks.push({ r, es: [el], loaded: false });

    if (loadChunk) this.loadChunk(r);
  }

  private loadChunk(r: PositionRange) {
    const c = this.lookupChunk(r);
    if (c == null) return false;
    if (c.loaded) return true;

    this.el.append(...c.es);
    c.loaded = true;
    return true;
  }

  private unloadChunk(r: PositionRange): void {
    const c = this.lookupChunk(r);
    if (c == null) return;
    if (!c.loaded) return;

    // Remove the chunk's elements
    for (const e of c.es) {
      this.el.removeChild(e);
    }

    c.loaded = false;
  }

  private unloadAllChunks(): void {
    this.el.replaceChildren();

    for (const c of this.chunks) {
      c.loaded = false;
    }
  }
}
