import type { Page } from '@playwright/test';

interface Point {
  readonly x: number;
  readonly y: number;
}

export interface TouchScreen {
  /** Says where every finger is now. Without fingers all of them are lifted. */
  touch(...fingers: readonly Point[]): Promise<void>;
}

/** Playwright can only tap, so holding and moving fingers goes straight to the browser. */
export async function touchScreen(page: Page): Promise<TouchScreen> {
  const browser = await page.context().newCDPSession(page);
  let down = 0;
  return {
    async touch(...fingers) {
      const type =
        fingers.length === 0 ? 'touchEnd' : fingers.length > down ? 'touchStart' : 'touchMove';
      down = fingers.length;
      const touchPoints = fingers.map(({ x, y }, id) => ({ x, y, id }));
      await browser.send('Input.dispatchTouchEvent', { type, touchPoints });
    },
  };
}

export async function joystickMiddle(page: Page): Promise<Point> {
  const box = await page.locator('.joystick').boundingBox();
  if (!box) throw new Error('The joystick is not on the screen');
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
}
