'use client';

import { useEffect, useRef } from 'react';

const COUNT = 26;
/** A string: how far its middle is from where it rests, and how fast it is moving. */
type StringState = { bend: number; speed: number; at: number };

/**
 * Strings from the top of the page to the bottom. Move across one and it is plucked: it swings, slower and slower,
 * until it is still. One after the other they are plucked once when the page opens.
 */
export function Strings() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const board = canvas.current;
    const ink = board?.getContext('2d');
    if (!board || !ink) return;
    const strings: StringState[] = Array.from({ length: COUNT }, () => ({ bend: 0, speed: 0, at: 0.5 }));
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let lastX: number | null = null;
    let started = 0;
    let colours = { rest: '', loud: '' };

    const read = () => {
      const style = getComputedStyle(board);
      colours = { rest: style.getPropertyValue('--string'), loud: style.getPropertyValue('--string-loud') };
      const ratio = Math.min(devicePixelRatio, 2);
      board.width = board.clientWidth * ratio;
      board.height = board.clientHeight * ratio;
      ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const xOf = (index: number) => ((index + 0.5) / COUNT) * board.clientWidth;

    const draw = (time: number) => {
      frame = 0;
      started ||= time;
      const wave = (time - started) / 34;
      let isMoving = !isCalm && wave < COUNT + 2;
      ink.clearRect(0, 0, board.clientWidth, board.clientHeight);
      for (const [index, string] of strings.entries()) {
        if (!isCalm && Math.floor(wave) === index && string.at === 0.5 && string.speed === 0 && string.bend === 0)
          string.speed = 5;
        // A spring that loses a little each time.
        string.speed = (string.speed - string.bend * (0.16 + index * 0.012)) * 0.965;
        string.bend += string.speed;
        if (Math.abs(string.bend) + Math.abs(string.speed) < 0.05) string.bend = string.speed = 0;
        else isMoving = true;
        const x = xOf(index);
        const height = board.clientHeight;
        ink.beginPath();
        ink.moveTo(x, 0);
        ink.quadraticCurveTo(x + string.bend * 2, height * string.at, x, height);
        ink.lineWidth = 1 + (1 - index / COUNT) * 3.5;
        ink.strokeStyle = Math.abs(string.bend) > 1.5 ? colours.loud : colours.rest;
        ink.stroke();
      }
      if (isMoving) frame = requestAnimationFrame(draw);
    };
    const wake = () => {
      frame ||= requestAnimationFrame(draw);
    };

    const handleMove = (event: PointerEvent) => {
      const box = board.getBoundingClientRect();
      const x = event.clientX - box.left;
      const y = event.clientY - box.top;
      if (lastX !== null && y > 0 && y < box.height && !isCalm) {
        const pull = Math.max(-26, Math.min(26, x - lastX));
        for (const [index, string] of strings.entries()) {
          const at = xOf(index);
          // Crossed between the last place and this one.
          if ((lastX - at) * (x - at) <= 0 && lastX !== x) {
            string.speed = pull * 0.5 + Math.sign(pull) * 3;
            string.at = Math.max(0.15, Math.min(0.85, y / box.height));
            wake();
          }
        }
      }
      lastX = x;
    };
    const redraw = () => {
      read();
      wake();
    };
    redraw();
    const sizes = new ResizeObserver(redraw);
    sizes.observe(board);
    const theme = new MutationObserver(redraw);
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      theme.disconnect();
      removeEventListener('pointermove', handleMove);
    };
  }, []);

  return <canvas ref={canvas} aria-hidden="true" className="strings absolute inset-0 size-full" />;
}
