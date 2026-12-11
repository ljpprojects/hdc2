// Abstraction over a dialog element. Rather than extending a HTMLDialogElement
// we create a child element, to support Safari, because the WebKit authors are
// little bitches who won't dare to conform to the spec (does any major
// engine or renderer even conform to its respective specs? V8 has PTC and
// WebKit has customised elements...)
export class HDC2Menu extends HTMLElement {
  protected readonly dialog: HTMLDialogElement;

  constructor() {
    super();
    this.dialog = document.createElement("dialog");

    const children = [...this.children];
    this.replaceChildren();
    this.dialog.replaceChildren(...children);

    this.appendChild(this.dialog);

    this.dialog.addEventListener("close", () => {
      delete document.body.dataset.veil;
    })
  }

  close(returnValue?: string): void {
    this.dialog.close(returnValue);
  }

  showModal(): void {
    document.body.dataset.veil = "true";
    this.dialog.show();
  }
}

customElements.define("hdc2-menu", HDC2Menu, {
  extends: "dialog"
});
