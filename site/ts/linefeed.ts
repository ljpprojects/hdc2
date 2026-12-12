export class LineFeed {
  protected lineElements: HTMLElement[];

  constructor(lineEls: HTMLElement[]) {
    if (lineEls.length === 0) throw "Must give at least 1 line element";
    this.lineElements = lineEls;
  }

  public println(line: string) {
    for (let i = 0; i < this.lineElements.length; i++) {
      if (i === 0) continue;
      const prev = this.lineElements[i - 1];
      const el = this.lineElements[i];
      prev.textContent = el.textContent;
    }

    console.trace("printing", line, "replacing", this.lineElements[this.lineElements.length - 1].textContent);
    this.lineElements[this.lineElements.length - 1].textContent = line;
  }
}