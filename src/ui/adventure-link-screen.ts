import { adventureTexts, codeTexts, linkTexts as texts } from '../content/adventure';
import { links } from '../content/site';
import { codeNumber, type TeacherCode } from '../core/adventure-link';
import type { Adventure } from '../core/adventure';
import { copyText } from './copy';
import { closeBar, closeButton, openDialog } from './dialog';
import { button, element, notice, showPanel } from './dom';

export type MadeLink =
  { readonly ok: true; readonly link: string } | { readonly ok: false; readonly problem: string };

export type LinkMaker = (adventure: Adventure, code: string) => Promise<MadeLink>;

/** Asks a teacher for the code and gives a link for the class. */
export function showLinkMaker(
  root: HTMLElement,
  onMake: (code: string) => Promise<MadeLink>,
): void {
  const dialog = openDialog(root, () => undefined);
  const message = notice();
  const code = element('input');
  // Hidden, because a class may be looking at the same screen.
  code.type = 'password';
  code.autocomplete = 'off';
  const result = element('div');
  const make = element('button', { className: 'primary', text: texts.make });
  const form = element(
    'form',
    { className: 'paste' },
    element('label', { className: 'paste' }, element('span', { text: texts.code }), code),
    element('div', { className: 'actions' }, make),
  );
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    message.textContent = '';
    make.disabled = true;
    void onMake(code.value).then((made) => {
      make.disabled = false;
      if (!made.ok) {
        message.textContent = made.problem;
        return;
      }
      const { link } = made;
      const copied = copyField(texts.link, link, texts.copy, 'primary');
      result.replaceChildren(
        element('p', { text: texts.ready }),
        ...copied.parts,
        element('p', { className: 'hint', text: texts.test }),
      );
      form.replaceWith(result);
      noCode.remove();
      copied.copy.focus();
    });
  });
  const contact = element('a', { text: texts.contact });
  contact.href = links.contact;
  contact.target = '_blank';
  contact.rel = 'noopener';
  const noCode = element(
    'p',
    { className: 'hint' },
    document.createTextNode(`${texts.noCode} `),
    contact,
  );
  dialog.append(
    closeBar(closeButton(dialog, adventureTexts.back, '')),
    element('h2', { text: texts.heading }),
    form,
    message,
    element('p', { className: 'hint', text: texts.keepSecret }),
    noCode,
  );
  code.focus();
}

export function showOpeningLink(root: HTMLElement): void {
  showPanel(
    root,
    element('section', { className: 'panel' }, element('p', { text: texts.checking })),
  );
}

export function showLinkProblem(
  root: HTMLElement,
  problem: string,
  {
    onAgain,
    onBack,
  }: {
    /** Only when trying again can help. */
    readonly onAgain?: () => void;
    readonly onBack: () => void;
  },
): void {
  const toGame = button(texts.toGame, onBack, onAgain ? '' : 'primary');
  const buttons = onAgain ? [button(texts.again, onAgain, 'primary'), toGame] : [toGame];
  const panel = element(
    'section',
    { className: 'panel' },
    element('h2', { text: texts.notOpened }),
    element('p', { text: problem }),
    element('div', { className: 'actions' }, ...buttons),
  );
  showPanel(root, panel, buttons[0]);
}

/** Makes a code for a teacher. Anybody may open it: a code off the list of the game does nothing. */
export function showCodeMaker(root: HTMLElement, onCreate: () => Promise<TeacherCode>): void {
  const message = notice();
  const result = element('div');
  const create = button(
    codeTexts.create,
    () => {
      onCreate().then(
        ({ code, key }) => {
          create.textContent = codeTexts.another;
          result.replaceChildren(
            ...copyField(codeTexts.code, code, codeTexts.copyCode).parts,
            element('p', { text: codeTexts.number(codeNumber(key)) }),
            ...copyField(codeTexts.key, key, codeTexts.copyKey).parts,
            element('p', { className: 'hint', text: codeTexts.keyHint }),
          );
        },
        () => {
          message.textContent = codeTexts.failed;
        },
      );
    },
    'primary',
  );
  const panel = element(
    'section',
    { className: 'panel' },
    element('h2', { text: codeTexts.heading }),
    element('p', { text: codeTexts.intro }),
    result,
    message,
    element('div', { className: 'actions' }, create),
  );
  showPanel(root, panel, create);
}

/** A long text to take away, which can also be copied by hand. */
function copyField(
  label: string,
  value: string,
  copyLabel: string,
  className = '',
): { readonly parts: readonly HTMLElement[]; readonly copy: HTMLButtonElement } {
  const field = element('textarea');
  field.rows = 3;
  field.readOnly = true;
  field.spellcheck = false;
  field.value = value;
  const message = notice();
  const copy = button(
    copyLabel,
    () => {
      void copyText(value).then((copied) => {
        message.textContent = copied ? adventureTexts.copied : adventureTexts.notCopied;
        if (!copied) field.select();
      });
    },
    className,
  );
  return {
    parts: [
      element('label', { className: 'paste' }, element('span', { text: label }), field),
      element('div', { className: 'actions' }, copy),
      message,
    ],
    copy,
  };
}
