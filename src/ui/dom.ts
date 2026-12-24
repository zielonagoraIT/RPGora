interface ElementOptions {
  readonly className?: string;
  /** Always set as plain text, so a hero's name or a save file can never inject markup. */
  readonly text?: string;
}

export function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  { className, text }: ElementOptions = {},
  ...children: Node[]
): HTMLElementTagNameMap[Tag] {
  const created = document.createElement(tag);
  if (className) created.className = className;
  if (text) created.textContent = text;
  created.append(...children);
  return created;
}

export function button(text: string, onClick: () => void, className = ''): HTMLButtonElement {
  const created = element('button', { className, text });
  created.type = 'button';
  created.addEventListener('click', onClick);
  return created;
}

/** A message that screen readers announce as soon as its text changes. */
export function notice(text = ''): HTMLParagraphElement {
  const created = element('p', { className: 'notice', text });
  created.setAttribute('role', 'alert');
  return created;
}

/** Shows a panel in place of the previous one and moves keyboard focus into it. */
export function showPanel(root: HTMLElement, panel: HTMLElement, focus?: HTMLElement): void {
  root.replaceChildren(panel);
  focus?.focus();
}
