import classes from './BrandLogo.module.css';

/**
 * The brand logo: the double D and the name. By default the two sit side by side on
 * phones and tablets and stack on computers, as the header needs; `stacked` keeps the
 * double D above the name on every screen. It takes its size, font and color from the
 * element around it. The same drawings for print are in public/media/brand/.
 */
export default function BrandLogo({ stacked = false }: { stacked?: boolean }) {
  return (
    <span className={`${classes.logo} ${stacked ? classes.stacked : classes.responsive}`}>
      <svg viewBox="0 0 180.82 100" fill="currentColor" aria-hidden="true" className={classes.mark}>
        <path d="M83.71 0V100H66.43V0ZM51.43 100Q36.14 100 24.57 93.79Q13 87.57 6.5 76.36Q0 65.14 0 50Q0 34.86 6.5 23.64Q13 12.43 24.57 6.21Q36.14 0 51.43 0H73.29V15.86H51.86Q44.43 15.86 38.14 18Q31.86 20.14 27.21 24.43Q22.57 28.71 19.93 35.14Q17.29 41.57 17.29 50Q17.29 58.43 19.93 64.86Q22.57 71.29 27.21 75.5Q31.86 79.71 38.14 81.93Q44.43 84.14 51.86 84.14H73.29V100ZM97.11 0V100H114.39V0ZM129.39 100Q144.68 100 156.25 93.79Q167.82 87.57 174.32 76.36Q180.82 65.14 180.82 50Q180.82 34.86 174.32 23.64Q167.82 12.43 156.25 6.21Q144.68 0 129.39 0H107.54V15.86H128.97Q136.39 15.86 142.68 18Q148.97 20.14 153.61 24.43Q158.25 28.71 160.89 35.14Q163.54 41.57 163.54 50Q163.54 58.43 160.89 64.86Q158.25 71.29 153.61 75.5Q148.97 79.71 142.68 81.93Q136.39 84.14 128.97 84.14H107.54V100Z" />
      </svg>
      <span className={classes.name}>DEMFIRAT</span>
    </span>
  );
}
