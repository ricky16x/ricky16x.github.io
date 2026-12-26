import React from 'react';

/** Left edges of the cabin windows, in the three runs between the doors. */
const CABIN_WINDOWS = [
  [517, 935],
  [967, 1322],
  [1386, 1726],
].flatMap(([from, to]) => Array.from({ length: Math.ceil((to - from) / 15.35) }, (_, i) => Math.round((from + i * 15.35 - 3.7) * 10) / 10));

/**
 * Airbus A350-1000 from the side, nose right, drawn over a photo so the proportions are the real ones.
 * The wheels touch the ground at y = 763. Its colours are its own in every theme. Use it once per page: the gradients have fixed ids.
 */
export const A350Drawing: React.FC<{ className?: string; gear?: boolean }> = ({ className, gear = true }) => (
  <svg viewBox="14 346 1876 420" shapeRendering="geometricPrecision" className={className} role="img" aria-label="Side view of an Airbus A350-1000">
      <defs>
        <linearGradient id="a350-pBody" gradientUnits="userSpaceOnUse" x1="0" y1="547" x2="0" y2="693">
          <stop offset="0" stopColor="#cfcac3" />
          <stop offset=".07" stopColor="#fbf8f3" />
          <stop offset=".3" stopColor="#ece8e2" />
          <stop offset=".55" stopColor="#cbc5bd" />
          <stop offset=".78" stopColor="#8f8780" />
          <stop offset=".93" stopColor="#5b4a40" />
          <stop offset="1" stopColor="#b8623a" />
        </linearGradient>
        <linearGradient id="a350-pEnds" gradientUnits="userSpaceOnUse" x1="200" y1="0" x2="1884" y2="0">
          <stop offset="0" stopColor="#120d0a" stopOpacity=".62" />
          <stop offset=".13" stopColor="#120d0a" stopOpacity=".12" />
          <stop offset=".22" stopColor="#120d0a" stopOpacity="0" />
          <stop offset=".9" stopColor="#120d0a" stopOpacity="0" />
          <stop offset="1" stopColor="#120d0a" stopOpacity=".38" />
        </linearGradient>
        <linearGradient id="a350-pFin" gradientUnits="userSpaceOnUse" x1="190" y1="370" x2="400" y2="560">
          <stop offset="0" stopColor="#ffc04d" />
          <stop offset=".55" stopColor="#ff9a1f" />
          <stop offset="1" stopColor="#d9601c" />
        </linearGradient>
        <linearGradient id="a350-pUnder" gradientUnits="userSpaceOnUse" x1="560" y1="500" x2="520" y2="640">
          <stop offset="0" stopColor="#8d857d" />
          <stop offset=".5" stopColor="#5e564f" />
          <stop offset="1" stopColor="#3a322c" />
        </linearGradient>
        <linearGradient id="a350-pRoot" gradientUnits="userSpaceOnUse" x1="700" y1="0" x2="1150" y2="0">
          <stop offset="0" stopColor="#17110d" stopOpacity="0" />
          <stop offset="1" stopColor="#17110d" stopOpacity=".45" />
        </linearGradient>
        <linearGradient id="a350-pTip" gradientUnits="userSpaceOnUse" x1="310" y1="400" x2="480" y2="500">
          <stop offset="0" stopColor="#ffb23a" />
          <stop offset="1" stopColor="#b9500f" />
        </linearGradient>
        <linearGradient id="a350-pNac" gradientUnits="userSpaceOnUse" x1="0" y1="634" x2="0" y2="748">
          <stop offset="0" stopColor="#bdb7af" />
          <stop offset=".12" stopColor="#fdfaf5" />
          <stop offset=".38" stopColor="#e2ddd6" />
          <stop offset=".7" stopColor="#8f8780" />
          <stop offset=".92" stopColor="#4d3f37" />
          <stop offset="1" stopColor="#c0683c" />
        </linearGradient>
        <linearGradient id="a350-pLip" gradientUnits="userSpaceOnUse" x1="0" y1="640" x2="0" y2="746">
          <stop offset="0" stopColor="#f4f1ec" />
          <stop offset=".3" stopColor="#ffffff" />
          <stop offset=".6" stopColor="#8b847d" />
          <stop offset="1" stopColor="#5b4335" />
        </linearGradient>
        <linearGradient id="a350-pCore" gradientUnits="userSpaceOnUse" x1="0" y1="664" x2="0" y2="720">
          <stop offset="0" stopColor="#3b332d" />
          <stop offset=".35" stopColor="#9a8d80" />
          <stop offset="1" stopColor="#231c18" />
        </linearGradient>
        <linearGradient id="a350-pBelly" gradientUnits="userSpaceOnUse" x1="0" y1="646" x2="0" y2="704">
          <stop offset="0" stopColor="#a39b93" />
          <stop offset=".6" stopColor="#6d645d" />
          <stop offset="1" stopColor="#a85a36" />
        </linearGradient>
        <linearGradient id="a350-pDoor" gradientUnits="userSpaceOnUse" x1="0" y1="662" x2="0" y2="718">
          <stop offset="0" stopColor="#8f8881" />
          <stop offset="1" stopColor="#c3bcb4" />
        </linearGradient>
        <linearGradient id="a350-pStab" gradientUnits="userSpaceOnUse" x1="180" y1="555" x2="170" y2="600">
          <stop offset="0" stopColor="#b9b2aa" />
          <stop offset="1" stopColor="#4c443d" />
        </linearGradient>
        <clipPath id="a350-cFus">
          <path d="M201 581C230 575 300 566 345 561 385 556 415 552 450 550 490 548 540 548 600 548H1600C1690 549 1748 556 1795 575 1826 588 1846 607 1860 624 1872 637 1884 645 1884 655 1884 664 1872 670 1855 676 1820 686 1790 691 1745 691H700C610 689 560 681 500 666 430 648 380 636 330 625 280 614 240 606 204 596 199 592 199 585 201 581Z" />
        </clipPath>
        <clipPath id="a350-cFin">
          <path d="M176 354H226C243 354 251 360 259 369L388 508C404 526 418 545 446 551L340 562 270 570Z" />
        </clipPath>
      </defs>
      <path d="M176 354H226C243 354 251 360 259 369L388 508C404 526 418 545 446 551L340 562 270 570Z" fill="url(#a350-pFin)" />
      <g clipPath="url(#a350-cFin)">
        <path d="M176 354 270 570 318 566 214 354Z" fill="#8a3407" opacity=".2" />
        <path d="M214 354 318 566" stroke="#7c2f06" strokeWidth="1.6" opacity=".7" />
        <path d="M233 440H257" stroke="#7c2f06" strokeWidth="1.2" opacity=".6" />
        <path d="M226 354C243 354 251 360 259 369L388 508C404 526 418 545 446 551" fill="none" stroke="#ffe3b0" strokeWidth="5" />
        <g transform="translate(263 452) scale(1.9)" fill="#1b100a">
          <path d="M6 6H28a12.5 12.5 0 0 1 4.6 24.1L42 42H32.6L17 22.5H28a5 5 0 0 0 0-9H6Z" />
          <path d="M6 20.5L23.2 42H6Z" />
        </g>
      </g>
      <path d="M201 581C230 575 300 566 345 561 385 556 415 552 450 550 490 548 540 548 600 548H1600C1690 549 1748 556 1795 575 1826 588 1846 607 1860 624 1872 637 1884 645 1884 655 1884 664 1872 670 1855 676 1820 686 1790 691 1745 691H700C610 689 560 681 500 666 430 648 380 636 330 625 280 614 240 606 204 596 199 592 199 585 201 581Z" fill="url(#a350-pBody)" />
      <g clipPath="url(#a350-cFus)">
        <path d="M201 581C230 575 300 566 345 561 385 556 415 552 450 550 490 548 540 548 600 548H1600C1690 549 1748 556 1795 575 1826 588 1846 607 1860 624 1872 637 1884 645 1884 655 1884 664 1872 670 1855 676 1820 686 1790 691 1745 691H700C610 689 560 681 500 666 430 648 380 636 330 625 280 614 240 606 204 596 199 592 199 585 201 581Z" fill="url(#a350-pEnds)" />
        <path d="M440 562C700 557 1300 557 1620 559 1700 560 1760 568 1800 585" fill="none" stroke="#fff" strokeWidth="5" opacity=".6" />
        <path d="M206 588C240 586 262 590 268 610" stroke="#5a524b" strokeWidth="1.4" fill="none" />
        <path d="M328 566C334 590 332 606 326 625" stroke="#7a726a" strokeWidth="1" fill="none" opacity=".6" />
        <g stroke="#5c544d" strokeWidth=".8" opacity=".33" fill="none">
          <path d="M425 552V648M640 548V690M905 548V640M1160 548V640M1400 548V691M1590 548V691M1712 553V691M1806 580V688M330 628H1862" />
        </g>
        <g fill="none" stroke="#6b635c" strokeWidth="1.1" opacity=".75">
          <path d="M556 630H622L632 676M556 630C556 650 560 664 565 674M1600 631H1669C1670 645 1665 664 1658 680M1600 631C1599 650 1594 670 1588 682" />
        </g>
        <path d="M1484 664H1512" stroke="#3b332d" strokeWidth="4" strokeDasharray="4 5" />
      </g>
      <g fill="none" stroke="#5d554e" strokeWidth="2.2">
        <rect x="453.5" y="576" width="27" height="50" rx="5" />
        <rect x="930.5" y="576" width="27" height="50" rx="5" />
        <rect x="1333.5" y="576" width="27" height="50" rx="5" />
        <rect x="1735.5" y="576" width="25" height="50" rx="5" />
      </g>
      <g fill="#2a2522">
        <rect x="459" y="595" width="4" height="5" rx="2" />
        <rect x="1340" y="595" width="4" height="5" rx="2" />
        <rect x="1741" y="595" width="4" height="5" rx="2" />
      </g>
      <g fill="#1a1a1f" stroke="#a9a199" strokeWidth="1">
        {CABIN_WINDOWS.map((x) => (
          <rect key={x} x={x} y="594" width="7.4" height="11.6" rx="3.7" />
        ))}
      </g>
      <path d="M1807 603C1806 594 1812 589 1821 590 1829 592 1839 602 1847 613 1838 617 1824 616 1815 613 1810 611 1807 608 1807 603Z" fill="#0d0c0f" />
      <path d="M1812 602C1812 597 1816 595 1820 595L1824 610 1816 609C1813 607 1812 605 1812 602Z" fill="#38434f" />
      <path d="M1824 596C1830 599 1836 605 1840 611L1829 611Z" fill="#4c5a68" />
      <path d="M1814 601C1815 598 1817 597 1820 597" stroke="#ffc98a" strokeWidth="1.3" fill="none" />
      <path d="M1848 632V645M1866 634C1870 640 1871 660 1864 672" stroke="#6b635c" strokeWidth="1.4" fill="none" />
      <path d="M966 548 960 538H965L974 548ZM1450 548 1444 538H1449L1458 548ZM494 550 490 543H494L501 549ZM1505 548C1506 545 1512 545 1518 545 1526 545 1530 546 1531 548Z" fill="#c9c2ba" />
      <path d="M700 690 708 698H714L716 690ZM1370 691 1367 701H1371L1379 691Z" fill="#7b726a" />
      <circle className="beacon" cx="1100" cy="546.5" r="3.2" fill="#ff4a2e" />
      <path d="M18 543C58 542 90 546 114 550L326 585C346 589 359 592 359 596 358 601 350 603 341 603L262 591C180 575 90 558 18 543Z" fill="url(#a350-pStab)" />
      <path d="M18 543C58 542 90 546 114 550L326 585C346 589 356 591 359 595" fill="none" stroke="#efeae3" strokeWidth="2.6" />
      <path d="M110 556 322 595" stroke="#2b2521" strokeWidth="1.2" opacity=".7" />
      <path d="M782 672C830 656 880 650 950 648H1290C1345 655 1375 676 1392 691 1280 704 1010 704 900 698 850 694 805 686 782 672Z" fill="url(#a350-pBelly)" />
      <path d="M900 698C1010 704 1280 704 1392 691" fill="none" stroke="#e08a55" strokeWidth="1.5" opacity=".7" />
      {gear && (
        <g className="gear">
          <g>
            <path d="M1012 690V738M1030 690V734" stroke="#191614" strokeWidth="7" />
            <circle cx="983" cy="744" r="14.5" fill="#060505" />
            <circle cx="983" cy="744" r="7.2" fill="#1d1a18" />
            <circle cx="1018" cy="744" r="14.5" fill="#060505" />
            <circle cx="1018" cy="744" r="7.2" fill="#1d1a18" />
            <circle cx="1053" cy="744" r="14.5" fill="#060505" />
            <circle cx="1053" cy="744" r="7.2" fill="#1d1a18" />
            <path d="M1006 690 999 742" stroke="#8c857e" strokeWidth="9" />
            <path d="M1003 706 1034 742M968 742 1000 716" stroke="#5d5751" strokeWidth="3.5" />
            <path d="M962 746H1041" stroke="#6d665f" strokeWidth="7" strokeLinecap="round" />
            <circle cx="966" cy="748" r="15" fill="#0c0b0b" />
            <circle cx="966" cy="748" r="14.2" fill="none" stroke="#3a3533" strokeWidth="1.2" />
            <circle cx="966" cy="748" r="7.8" fill="#8d8781" />
            <circle cx="966" cy="748" r="5.7" fill="#4a4541" />
            <circle cx="966" cy="748" r="2.2" fill="#c9c2ba" />
            <circle cx="1002" cy="748" r="15" fill="#0c0b0b" />
            <circle cx="1002" cy="748" r="14.2" fill="none" stroke="#3a3533" strokeWidth="1.2" />
            <circle cx="1002" cy="748" r="7.8" fill="#8d8781" />
            <circle cx="1002" cy="748" r="5.7" fill="#4a4541" />
            <circle cx="1002" cy="748" r="2.2" fill="#c9c2ba" />
            <circle cx="1038" cy="748" r="15" fill="#0c0b0b" />
            <circle cx="1038" cy="748" r="14.2" fill="none" stroke="#3a3533" strokeWidth="1.2" />
            <circle cx="1038" cy="748" r="7.8" fill="#8d8781" />
            <circle cx="1038" cy="748" r="5.7" fill="#4a4541" />
            <circle cx="1038" cy="748" r="2.2" fill="#c9c2ba" />
            <path d="M994 664H1040L1052 703 1027 706 1019 718 971 713Z" fill="url(#a350-pDoor)" />
            <path d="M1027 666 1034 704" stroke="#5f5953" strokeWidth="1" />
          </g>
          <g>
            <circle cx="1766" cy="751" r="12" fill="#060505" />
            <circle cx="1766" cy="751" r="6.0" fill="#1d1a18" />
            <path d="M1771 688 1774 748" stroke="#98918a" strokeWidth="6.5" />
            <path d="M1773 720 1757 706M1776 704 1790 698" stroke="#5d5751" strokeWidth="3" />
            <circle cx="1779" cy="751" r="12" fill="#0c0b0b" />
            <circle cx="1779" cy="751" r="11.2" fill="none" stroke="#3a3533" strokeWidth="1.2" />
            <circle cx="1779" cy="751" r="6.2" fill="#8d8781" />
            <circle cx="1779" cy="751" r="4.6" fill="#4a4541" />
            <circle cx="1779" cy="751" r="1.8" fill="#c9c2ba" />
            <path d="M1776 688 1811 687 1810 702 1777 705Z" fill="url(#a350-pDoor)" />
          </g>
        </g>
      )}
      <path d="M1062 650C1100 640 1180 632 1282 633L1230 646 1150 664 1095 684C1078 676 1066 664 1062 650Z" fill="#6f675f" />
      <path d="M1062 650C1100 640 1180 632 1282 633" fill="none" stroke="#d8d2ca" strokeWidth="2" />
      <path d="M1152 666C1132 669 1118 674 1110 682V703C1122 711 1136 716 1152 720Z" fill="url(#a350-pCore)" />
      <path d="M1112 682 1086 693 1112 703Z" fill="#4b423b" />
      <path d="M1128 672V713" stroke="#1b1512" strokeWidth="1.4" />
      <path d="M1147 653C1165 642 1212 635 1262 635 1292 635 1310 640 1316 648 1327 668 1327 716 1316 739 1308 746 1290 747 1262 747 1218 747 1178 742 1147 735 1151 712 1151 676 1147 653Z" fill="url(#a350-pNac)" />
      <path d="M1301 638C1310 641 1314 644 1316 648 1327 668 1327 716 1316 739 1313 743 1308 745 1301 746 1310 718 1310 668 1301 638Z" fill="url(#a350-pLip)" />
      <path d="M1217 638C1222 670 1222 714 1217 745M1278 636C1285 668 1285 716 1278 747M1301 638C1310 668 1310 718 1301 746" fill="none" stroke="#5f5750" strokeWidth="1.2" opacity=".8" />
      <path d="M1147 653C1151 676 1151 712 1147 735" fill="none" stroke="#1d1714" strokeWidth="3" />
      <path d="M1165 655C1205 646 1250 645 1296 648" stroke="#fff" strokeWidth="4" opacity=".75" fill="none" strokeLinecap="round" />
      <path d="M1240 647 1259 650 1242 656Z" fill="#3b332d" />
      <path d="M294 399C322 396 338 400 354 409 402 436 442 466 500 499 545 514 600 526 690 543 800 566 900 590 1000 608 1060 619 1110 629 1140 632L1146 641C1120 652 1085 662 1050 664 1010 660 985 652 960 646 930 638 890 624 850 613L700 574 503 530C462 522 430 513 405 497 370 470 340 438 304 405Z" fill="url(#a350-pUnder)" />
      <path d="M700 545 1000 608C1060 619 1110 629 1140 632L1146 641C1120 652 1085 662 1050 664 1010 660 985 652 960 646 930 638 890 624 850 613L700 574Z" fill="url(#a350-pRoot)" />
      <path d="M294 399C322 396 338 400 354 409 402 436 442 466 494 496 465 500 435 498 405 497 370 470 340 438 304 405Z" fill="url(#a350-pTip)" />
      <path d="M530 524C640 546 760 574 880 606 930 620 975 634 1030 644M503 520 860 602M640 541 632 556M760 567 750 584M890 592 876 618" fill="none" stroke="#231c18" strokeWidth="1.3" opacity=".75" />
      <path d="M294 399C322 396 338 400 354 409 402 436 442 466 500 499 545 514 600 526 690 543 800 566 900 590 1000 608 1060 619 1110 629 1140 632 1144 634 1145 637 1142 639 1100 637 1050 627 1000 617 900 598 800 574 690 550 600 532 545 519 498 503 440 470 400 441 352 413 338 405 320 401 294 399Z" fill="#f3efe9" />
      <g fill="#7a7169" stroke="#2b231e" strokeWidth=".8">
        <path d="M560 540C590 538 622 545 640 556 612 560 580 552 548 546Z" />
        <path d="M668 565C702 562 745 570 770 584 735 589 690 580 654 571Z" />
        <path d="M788 594C828 590 880 600 910 616 868 623 818 612 772 601Z" />
      </g>
      <path d="M548 546C580 552 612 560 640 556M654 571C690 580 735 589 770 584M772 601C818 612 868 623 910 616" fill="none" stroke="#c9875f" strokeWidth="1.3" />
      <circle cx="560" cy="517" r="2.6" fill="#5dffb0" />
    </svg>
);
