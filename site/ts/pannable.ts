// Implement panning through some container's view, is this a weird way of doing
// it? (probably)

export class Pannable {
  protected el: HTMLElement;
  protected interact: HTMLElement;
  protected _zoom: number = 1;
  protected _pan: [number, number] = [0, 0];

  constructor(el: HTMLElement, interact?: HTMLElement) {
    this.el = el;
    this.interact = interact ?? el;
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

const isInRange = (p: [number, number], r: PositionRange) =>
  p[0] >= r.s[0] && p[0] < r.e[0] && p[1] >= r.s[1] && p[1] < r.e[1];

export type ChunkedPannableOpts = {
  /**
   * How many chunks away the furthest chunk we will load should be. Defaults to
   * 2.
   */
  loadDistance?: number,

  /**
   * How far through the current chunk we should be before we load the next
   * chunk. Defaults to two thirds.
   */
  loadThreshold?: number,

  /**
   * The object to listen for interactions on. Defaults to the same element as
   * the one we manipulate for pan/zoom. This should usually be set to something
   * other than the default.
   */
  interact?: HTMLElement
};

export class ChunkedPannable extends Pannable {
  /**
   * How many chunks away the furthest chunk we will load should be.
   */
  public readonly loadDistance: number;

  /**
   * How far through the current chunk we should be to load the next chunk.
   */
  public readonly loadThreshold: number;

  private chunks: Map<PositionRange, HTMLElement[]> = new Map();
  private _chunkWidth: number;
  private _chunkHeight: number;
  private _obs: ResizeObserver;
  private _loadedChunks: Set<PositionRange> = new Set();

  constructor(
    el: HTMLElement,
    opts?: ChunkedPannableOpts,
  ) {
    super(el, opts?.interact);

    el.replaceChildren();

    this.loadDistance = opts?.loadDistance ?? 2;
    this.loadThreshold = opts?.loadThreshold ?? 2 / 3;

    this._chunkWidth = el.clientWidth * 3;
    this._chunkHeight = el.clientHeight * 3;

    this._obs = new ResizeObserver(([e]) => {
      const { inlineSize: width, blockSize: height } = e.borderBoxSize[0];

      this._chunkWidth = width * 3;
      this._chunkHeight = height * 3;
    });

    this._obs.observe(el);
  }

  // Override the pan setter so it loads/unloads chunks
  public override set pan(p: [number, number]) {
    const [dx, dy] = this._pan.map((v, i) => Math.abs(p[i] - v));
    if (dx < this._chunkWidth && dy < this._chunkHeight) {
      super.pan = p;
      return;
    };

    const x = Math.trunc(p[0] / this._chunkWidth);
    const y = Math.trunc(p[1] / this._chunkHeight);
    const r: PositionRange = {
      s: [x, y],
      e: [x + this._chunkWidth, y + this._chunkHeight]
    };

    super.pan = [x, y];

    this.loadChunk(r); // Always load the chunk p is in

    // Check if we are over the threshold for loading a new chunk

    const rx = p[0] % this._chunkWidth;
    const ry = p[1] % this._chunkHeight;

    const [left, right, top, bottom] = [r.s[0], r.e[0], r.s[1], r.e[1]];
    for (let i = 0; i < )

    // If rx > this._chunkWidth * 2 / 3 then load the chunk to the right also
  }

  get loadedChunks() {
    return this._loadedChunks;
  }

  get chunkWidth() {
    return this._chunkWidth;
  }

  get chunkHeight() {
    return this._chunkHeight;
  }

  public insertElement(el: HTMLElement, pos: [number, number]) {
    const x = Math.trunc(pos[0] / this._chunkWidth);
    const y = Math.trunc(pos[1] / this._chunkHeight);
    const r: PositionRange = {
      s: [x, y],
      e: [x + this._chunkWidth, y + this._chunkHeight]
    };

    if (this.chunks.has(r)) {
      this.chunks.get(r)!.push(el);
      return;
    }

    // If we are here we need to create that chunk

    this.chunks.set(r, [el]);
  }

  private loadChunk(r: PositionRange) {
    const c = this.chunks.get(r);
    if (c == null) return false;

    this.el.replaceChildren(...c);
    this._loadedChunks.push(r);
    return true;
  }

  private unloadChunk(r: PositionRange): void {
    if (!this._loadedChunks.has(r)) return;

    const c = this.chunks.get(r);
    if (c == null) return;

    // Remove the chunk's elements

  }

  private unloadAllChunks(): void {
    this.el.replaceChildren();
    this._loadedChunks.clear();
  }
}

export let pannables: Pannable[] = [...document.querySelectorAll<HTMLElement>(".pan")]
  .map((el) => ({
    el,
    interact: el.dataset["slinteract"] != null
      ? document.querySelector(el.dataset["slinteract"])!
      : el,
    zoom: 1,
    pan: [0, 0],
  })
);

const ZOOM_RATE = 1e-2;

export const scanPannables = () => {
  pannables = [...document.querySelectorAll<HTMLElement>(".pan")]
    .map((el) => ({
      el,
      interact: el.dataset["slinteract"] != null
        ? document.querySelector(el.dataset["slinteract"])!
        : el,
      zoom: 1,
      pan: [0, 0],
    })
  );

  for (const pannable of pannables) {
    // As long as the pointer goes down inside the element we don't care where it
    // goes
    pannable.interact.addEventListener("pointerdown", (e) =>
      pointers.set(e.pointerId, { pos: [e.clientX, e.clientY], pannable })
    );

    pannable.interact.addEventListener("wheel", (e) => {
      e.preventDefault();

      const oldZoom = pannable.zoom;
      pannable.zoom = pannable.zoom + e.deltaY * ZOOM_RATE;

      const r = pannable.zoom / oldZoom;
      const b = pannable.interact.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;

      pannable.pan[0] = x - (x - pannable.pan[0]) * r;
      pannable.pan[1] = y - (y - pannable.pan[1]) * r;

      pannable.el.style.left = `${pannable.pan[0]}px`;
      pannable.el.style.top = `${pannable.pan[1]}px`;
      pannable.el.style.scale = pannable.zoom.toString();

      console.log(pannable.zoom)
    });
  }

  document.addEventListener("pointermove", (e) => {
    const pointer = pointers.get(e.pointerId);
    if (pointer == null) return; // Pointer is not down

    const pannable = pointer.pannable;

    pointer.pos = [e.clientX, e.clientY];

    // If there are more than 2 pointers this gesture is unsupported
    if (pointers.size > 2) return;

    console.log([pointers.size, e.buttons])

    if (pointers.size == 1 && e.buttons == 1) {
      pannable.pan[0] += e.movementX;
      pannable.pan[1] += e.movementY;

      // Apply the pan
      pannable.el.style.left = `${pannable.pan[0]}px`;
      pannable.el.style.top = `${pannable.pan[1]}px`;
    } else if (pointers.size == 2 && e.buttons == 1) {
      // TODO: zoom
    }
  });
}

// All pointers in this map are in the down state, but we check which buttons
// are pressed later anyway
const pointers = new Map < number, { pos: [number, number], pannable: Pannable }>();

document.addEventListener("pointerup", (e) => pointers.delete(e.pointerId));
