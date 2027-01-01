import { optimizeLandingImageUrl } from "@/lib/landingImageUrl";

type LandingImageProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** LCP hero — eager load + fetchPriority high */
  priority?: boolean;
  className?: string;
  onClick?: React.MouseEventHandler<HTMLImageElement>;
};

export function LandingImage({
  src,
  alt,
  width,
  height,
  priority = false,
  className,
  onClick,
}: LandingImageProps) {
  const imgProps = {
    alt,
    width,
    height,
    className,
    onClick,
    loading: (priority ? "eager" : "lazy") as "eager" | "lazy",
    decoding: "async" as const,
    ...(priority ? { fetchPriority: "high" as const } : {}),
  };

  if (!src) return null;

  return <img src={optimizeLandingImageUrl(src, { width, height })} {...imgProps} />;
}
