import { each, escape, paragraph, prose } from './html';

/** Parts that the pages for parents and schools have in common. */

interface Pitch {
  readonly heading: string;
  readonly intro: string;
  /** Said in small letters under the button. */
  readonly free: string;
  /** What the picture shows, for those who cannot see it. */
  readonly picture: string;
}

/** The top of a page: what it offers, one button and a picture of the game. */
export const pitch = (
  { heading, intro, free, picture }: Pitch,
  button: string,
  image: string,
): string => `<section class="pitch band"><div class="wrap">
  <div>
    <h1>${prose(heading)}</h1>
    ${paragraph(intro, 'lead')}
    <p class="next">${button}</p>
    ${paragraph(free, 'source')}
  </div>
  <img src="${image}" width="1800" height="1440" alt="${escape(picture)}">
</div></section>`;

interface Facts {
  readonly heading: string;
  readonly list: readonly { readonly title: string; readonly text: string }[];
}

export const shortFacts = ({
  heading,
  list,
}: Facts): string => `<section class="before band"><div class="wrap">
  <h2>${prose(heading)}</h2>
  <dl>${each(
    list,
    ({ title, text }) => `<div><dt>${prose(title)}</dt><dd>${prose(text)}</dd></div>`,
  )}</dl>
</div></section>`;
