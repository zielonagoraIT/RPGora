import { lessons, links, schoolsPage, type Lesson } from '../content/site';
import { quests } from '../content/story';
import type { Puzzle } from '../core/puzzle';
import { footer, plainHeader } from './home-page';
import { each, link, paragraph, prose } from './html';

export function readForSchools(): string {
  const { heading, intro, today, invitation, play, contact } = schoolsPage;
  return `${plainHeader()}
<main id="content" class="reading">
  <div class="wrap">
    <h1>${prose(heading)}</h1>
    ${paragraph(intro, 'lead')}
    ${whatTheyLearn()}
    ${ownAdventures()}
    <section><h2>${prose(today.heading)}</h2>
    <ul class="points">${each(today.points, (point) => `<li>${prose(point)}</li>`)}</ul></section>
    <section><h2>${prose(invitation.heading)}</h2>
    <div>${paragraph(invitation.text)}
    <p class="next">${link(links.contact, contact, 'button')} ${link('./graj.html#start', play, 'button quiet')}</p></div></section>
  </div>
</main>
${footer()}`;
}

function whatTheyLearn(): string {
  const { heading, intro, quest } = schoolsPage.lessons;
  const lesson = ({ subject, learns, quest: id, task }: Lesson): string => {
    const name = quests.find((one) => one.id === id)?.name ?? '';
    return `<li><div><h3>${prose(subject)}</h3>
    ${paragraph(learns)}
    ${paragraph(`${quest} „${name}”`, 'giver')}</div>
    <div class="task">${taskText(task)}</div></li>`;
  };
  return `<div class="part"><h2>${prose(heading)}</h2>
  ${paragraph(intro)}
  <ul class="lessons">${each(lessons, lesson)}</ul></div>`;
}

function taskText(task: Puzzle): string {
  const lines = [
    ...(task.notes ?? []),
    ...(task.kind === 'number' ? [] : task.options.map(({ text }) => text)),
  ];
  return `<p><b>${prose(task.question)}</b></p>
  <ul class="points">${each(lines, (line) => `<li>${prose(line)}</li>`)}</ul>`;
}

function ownAdventures(): string {
  const { heading, stage, intro, steps, create, code, example } = schoolsPage.adventures;
  return `<div class="part own"><p class="stage">${stage}</p>
  <h2>${prose(heading)}</h2>
  ${paragraph(intro)}
  <ol>${each(steps, (step) => `<li>${prose(step)}</li>`)}</ol>
  <p class="next">${link('./graj.html#przygoda', create, 'button quiet')}</p>
  <h3>${prose(code.heading)}</h3>
  ${each(code.paragraphs, (text) => paragraph(text))}
  <p>${link(links.contact, code.contact)}</p>
  <h3>${prose(example.heading)}</h3>
  <p><b>${prose(example.question)}</b></p>
  <div class="pair">${each(
    example.players,
    ({ who, clues }) =>
      `<div class="task"><h4>${prose(who)}</h4>${each(clues, (clue) => paragraph(clue))}</div>`,
  )}</div>
  <details><summary>${example.show}</summary>${paragraph(example.answer)}</details></div>`;
}
