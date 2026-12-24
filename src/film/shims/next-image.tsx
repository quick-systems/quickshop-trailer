import { Img } from "remotion";
import { asset } from "../core/asset";

type Props = React.ImgHTMLAttributes<HTMLImageElement> & { src: string; fill?: boolean; sizes?: string; priority?: boolean; unoptimized?: boolean; quality?: number };

const NEXT_ONLY = ["sizes", "priority", "unoptimized", "quality"];

const NextImage: React.FC<Props> = ({ src, fill, style, ...rest }) => {
  const props = Object.fromEntries(Object.entries(rest).filter(([name]) => !NEXT_ONLY.includes(name)));
  return <Img src={asset(src)} style={fill ? { position: "absolute", inset: 0, width: "100%", height: "100%", ...style } : style} {...props} />;
};

export default NextImage;
