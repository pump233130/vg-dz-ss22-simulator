import React from 'react';

interface CircleProps {
  size: number;
  className?: string;
}

export const CircleV: React.FC<CircleProps> = ({ size, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 152 152"
    fill="none"
    className={`select-none pointer-events-none ${className}`}
  >
    <circle cx="76" cy="76" r="74" stroke="#6E7480" strokeOpacity="0.2" strokeWidth="1" />
    <circle cx="76" cy="76" r="71" stroke="#6E7480" strokeWidth="1" strokeDasharray="18 6 4 6" />
    <circle cx="76" cy="76" r="64" stroke="#9BA2AE" strokeWidth="1.6" strokeDasharray="26 8 10 8" />
    <circle cx="76" cy="76" r="56" stroke="#525866" strokeWidth="3" strokeDasharray="14 4 6 4 22 6" />
    <circle cx="76" cy="76" r="47" stroke="#B4BBC6" strokeWidth="1.4" strokeDasharray="30 6 8 6" />
    <circle cx="76" cy="76" r="39" stroke="#6E7480" strokeWidth="2" strokeDasharray="10 5" />
    <circle cx="76" cy="76" r="24" stroke="#9BA2AE" strokeWidth="1.5" />
    <g stroke="#7A818E" strokeWidth="1">
      <line x1="76" y1="2" x2="76" y2="26" />
      <line x1="76" y1="126" x2="76" y2="150" />
      <line x1="2" y1="76" x2="26" y2="76" />
      <line x1="126" y1="76" x2="150" y2="76" />
      <line x1="20" y1="20" x2="40" y2="40" />
      <line x1="112" y1="112" x2="132" y2="132" />
      <line x1="132" y1="20" x2="112" y2="40" />
      <line x1="40" y1="112" x2="20" y2="132" />
    </g>
    <polygon
      points="76,42 84,65 108,58 90,76 108,94 84,87 76,110 68,87 44,94 62,76 44,58 68,65"
      fill="#181A1F"
      stroke="#D4D8DF"
      strokeWidth="1.6"
    />
    <polygon
      points="76,55 81,70 96,66 85,76 96,86 81,82 76,97 71,82 56,86 67,76 56,66 71,70"
      stroke="#8B929E"
      strokeWidth="1.1"
      fill="none"
    />
    <circle cx="76" cy="76" r="6" fill="#131518" stroke="#D4D8DF" strokeWidth="1.4" />
  </svg>
);

export const CircleR: React.FC<CircleProps> = ({ size, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 140 140"
    fill="none"
    className={`select-none pointer-events-none ${className}`}
  >
    <circle cx="70" cy="70" r="68" stroke="#5A606D" strokeOpacity="0.2" strokeWidth="1" />
    <circle cx="70" cy="70" r="65" stroke="#5A606D" strokeWidth="1" strokeDasharray="16 6 4 6" />
    <circle cx="70" cy="70" r="58" stroke="#9AA1AE" strokeWidth="1.5" strokeDasharray="22 7 8 7" />
    <circle cx="70" cy="70" r="50" stroke="#4D535F" strokeWidth="3.2" strokeDasharray="12 5 6 4 18 6" />
    <circle cx="70" cy="70" r="42" stroke="#7A818E" strokeWidth="1.2" strokeDasharray="24 6" />
    <circle cx="70" cy="70" r="34" stroke="#B4BBC6" strokeWidth="1.4" strokeDasharray="10 4 4 4" />
    <circle cx="70" cy="70" r="24" stroke="#6E7480" strokeWidth="1.8" />
    <circle cx="70" cy="70" r="17" stroke="#9AA1AE" strokeWidth="1.2" />
    <g stroke="#6E7480" strokeWidth="1.1">
      <line x1="70" y1="6" x2="70" y2="20" />
      <line x1="70" y1="120" x2="70" y2="134" />
      <line x1="6" y1="70" x2="20" y2="70" />
      <line x1="120" y1="70" x2="134" y2="70" />
      <line x1="25" y1="25" x2="35" y2="35" />
      <line x1="105" y1="105" x2="115" y2="115" />
      <line x1="115" y1="25" x2="105" y2="35" />
      <line x1="35" y1="105" x2="25" y2="115" />
    </g>
  </svg>
);

export const CircleG: React.FC<CircleProps> = ({ size, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 128 128"
    fill="none"
    className={`select-none pointer-events-none ${className}`}
  >
    <circle cx="64" cy="64" r="62" stroke="#5A606D" strokeOpacity="0.22" strokeWidth="1" />
    <circle cx="64" cy="64" r="59" stroke="#5A606D" strokeWidth="1" strokeDasharray="14 6" />
    <circle cx="64" cy="64" r="52" stroke="#9AA1AE" strokeWidth="1.5" strokeDasharray="20 6 6 6" />
    <circle cx="64" cy="64" r="44" stroke="#484E5A" strokeWidth="2.6" strokeDasharray="10 4 16 5" />
    <circle cx="64" cy="64" r="34" stroke="#B4BBC6" strokeWidth="1.2" strokeDasharray="16 5" />
    <polygon
      points="64,34 89.98,49 89.98,79 64,94 38.02,79 38.02,49"
      stroke="#8B929E"
      strokeWidth="1.4"
      fill="#141619"
    />
    <circle cx="64" cy="64" r="13" stroke="#D4D8DF" strokeWidth="1.3" />
    <g stroke="#6E7480" strokeWidth="1">
      <line x1="64" y1="2" x2="64" y2="14" />
      <line x1="64" y1="114" x2="64" y2="126" />
      <line x1="2" y1="64" x2="14" y2="64" />
      <line x1="114" y1="64" x2="126" y2="64" />
    </g>
  </svg>
);
