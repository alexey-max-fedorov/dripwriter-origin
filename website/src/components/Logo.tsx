interface LogoProps {
  size?: number;
  drop?: string;
  page?: string;
  mark?: string;
}

/** The Clankwriter mark. Recolour it with props when it sits on gold. */
export function Logo({ size = 36, drop = "#C9A84C", page = "#000", mark = "#FFFDF4" }: LogoProps) {
  return (
    <svg width={size} height={size} viewBox="115 96 1024 1024" fill="none" aria-hidden="true">
      <path
        fill={drop}
        d="M626.5 109C645.8 109 654.6 122.9 661.6 132.1L776.9 282.2C859.1 396.9 1005.1 572 1005.1 727.5C1005.1 907.3 840.1 1106.1 626.5 1106.1C412.9 1106.1 247.9 907.3 247.9 727.5C247.9 572 393.9 396.9 476.1 282.2L591.4 132.1C598.4 122.9 607.2 109 626.5 109Z"
      />
      <path
        fill={page}
        d="M524 405H700Q712 405 721 414L828 521Q837 530 837 542V898A75 75 0 0 1 762 973H583C552 975 528 979 495 979C423 979 375 940 375 884C375 855 390 832 416 816V513A108 108 0 0 1 524 405Z"
      />
      <path
        fill={drop}
        d="M710 442V512Q710 532 730 532H800ZM423 861C456 852 490 873 517 906C538 932 554 954 573 971C487 963 414 932 423 861Z"
      />
      <path
        stroke={mark}
        strokeWidth="36.5"
        strokeLinecap="round"
        d="M507 521.5H647M507 589H746M529 770.5H756M642.5 657V884M562.2 690.2L722.8 850.8M722.8 690.2L562.2 850.8"
      />
    </svg>
  );
}
