import type { CSSProperties } from 'react';

import { cn } from '@/lib/cn';

const A = 'var(--pa)';
const B = 'var(--pb)';
const C = 'var(--pc)';
const D = 'var(--pd)';
const many = (count: number) => Array.from({ length: count }, (_, index) => index);

/* The drawings of the season, on a 400 × 500 sheet: simple shapes that look the way each evening sounds. */
const ART: Record<string, React.ReactNode> = {
  bow: (
    <>
      {many(4).map((string) => (
        <path key={string} d={`M${146 + string * 36} -10V510`} stroke={C} strokeWidth={9 - string * 2} />
      ))}
      <path d="M-20 392 420 214" stroke={B} strokeWidth="34" />
      <path d="M-20 416 420 238" stroke={D} strokeWidth="7" />
    </>
  ),
  horn: (
    <>
      {many(6).map((ring) => (
        <circle key={ring} cx="268" cy="300" r={214 - ring * 36} fill={[B, A, C, A, B, C][ring]} />
      ))}
      <path d="M-10 96h170a60 60 0 0 1 60 60v40" stroke={C} strokeWidth="30" fill="none" />
    </>
  ),
  oud: (
    <>
      <path d="M200 116c120 60 156 160 128 244-20 62-72 98-128 98s-108-36-128-98c-28-84 8-184 128-244z" fill={B} />
      <circle cx="200" cy="322" r="58" fill={A} />
      <circle cx="200" cy="322" r="40" fill={D} />
      <path d="M176 -10h48v166h-48z" fill={C} />
      {many(5).map((string) => (
        <path key={string} d={`M${184 + string * 8} -10V424`} stroke={A} strokeWidth="2.5" />
      ))}
      <path d="M150 420h100v12H150z" fill={A} />
    </>
  ),
  drum: (
    <>
      {(
        [
          [112, 150, 92, B],
          [304, 236, 74, C],
          [128, 372, 104, D],
          [318, 416, 60, B],
        ] as const
      ).map(([x, y, radius, fill]) => (
        <g key={x}>
          <circle cx={x} cy={y} r={radius} fill={fill} />
          <circle cx={x} cy={y} r={radius * 0.62} fill="none" stroke={A} strokeWidth="9" />
          <circle cx={x} cy={y} r={radius * 0.24} fill={A} />
        </g>
      ))}
      <path d="M392 40 250 178" stroke={C} strokeWidth="16" strokeLinecap="round" />
    </>
  ),
  pipes: (
    <>
      {many(9).map((pipe) => {
        const height = 200 + Math.abs(pipe - 4) * 56;
        return (
          <g key={pipe}>
            <path d={`M${22 + pipe * 40} ${500 - height}h32V510h-32z`} fill={pipe % 3 === 1 ? D : pipe % 2 ? C : B} />
            <path d={`M${28 + pipe * 40} ${500 - height + 70}h20l-4 26h-12z`} fill={A} />
          </g>
        );
      })}
    </>
  ),
  rain: (
    <>
      {many(48).map((drop) => (
        <path
          key={drop}
          d={`M${((drop * 83) % 420) - 4} ${(drop * 57) % 430}l-16 58`}
          stroke={drop % 7 === 3 ? C : drop % 4 === 0 ? D : B}
          strokeWidth={drop % 7 === 3 ? 12 : 6}
          strokeLinecap="round"
        />
      ))}
      <path d="M0 430q100-60 200-60t200 60v80H0z" fill={B} />
      <path d="M0 462q100-46 200-46t200 46v50H0z" fill={C} />
    </>
  ),
  keys: (
    <>
      {many(8).map((key) => (
        <path
          key={key}
          d={`M${key * 50 + 3} 130h44V510h-44z`}
          fill={key === 2 ? C : key === 5 ? D : A}
          stroke={B}
          strokeWidth="6"
        />
      ))}
      {[0, 1, 3, 4, 5].map((key) => (
        <path key={key} d={`M${key * 50 + 34} 130h32v220h-32z`} fill={B} />
      ))}
      <path d="M0 116h400v20H0z" fill={C} />
    </>
  ),
  reel: (
    <>
      <path d="M0 356q50-34 100 0t100 0 100 0 100 0v160H0z" fill={B} />
      <path d="M0 410q50-34 100 0t100 0 100 0 100 0v100H0z" fill={A} opacity="0.5" />
      <circle cx="226" cy="214" r="118" fill={C} />
      {many(5).map((hole) => (
        <circle key={hole} cx="226" cy="150" r="27" fill={A} transform={`rotate(${hole * 72} 226 214)`} />
      ))}
      <circle cx="226" cy="214" r="13" fill={D} />
      <path d="M108 214v170" stroke={D} strokeWidth="14" />
    </>
  ),
};

type Props = { art: string; colours: string[]; className?: string };
export const Poster = ({ art, colours: [a = '#2a1140', b = '#ff5b2e', c = '#ffffff', d = b], className }: Props) => (
  <svg
    viewBox="0 0 400 500"
    aria-hidden="true"
    preserveAspectRatio="xMidYMid slice"
    className={cn('block bg-(--pa)', className)}
    style={{ '--pa': a, '--pb': b, '--pc': c, '--pd': d } as CSSProperties}
  >
    {ART[art]}
  </svg>
);
export const POSTERS = Object.keys(ART);
