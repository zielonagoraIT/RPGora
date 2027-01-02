import { contactAddress, contactTexts as texts } from '../content/contact';

/**
 * Shows our address in place of the text of a link, but only once somebody uses the link. The same
 * click then opens the mail program, because browsers follow the new address.
 */
export function revealOnClick(link: HTMLAnchorElement): void {
  link.addEventListener(
    'click',
    () => {
      const address = contactAddress();
      link.href = `mailto:${address}`;
      link.textContent = address;
      const status = document.createElement('span');
      status.setAttribute('role', 'status');
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.className = 'button quiet';
      copy.textContent = texts.copy;
      copy.addEventListener('click', () => {
        void copyAddress(address).then((copied) => {
          status.textContent = copied ? texts.copied : texts.notCopied;
        });
      });
      link.after(' ', copy, ' ', status);
      // Screen readers announce only what changes in a status that is already on the page.
      requestAnimationFrame(() => {
        status.textContent = texts.hint;
      });
    },
    { once: true },
  );
}

async function copyAddress(address: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(address);
    return true;
  } catch {
    return false;
  }
}

export function prepareContactLinks(root: ParentNode): void {
  for (const link of root.querySelectorAll<HTMLAnchorElement>('a[data-contact]')) {
    revealOnClick(link);
  }
}
