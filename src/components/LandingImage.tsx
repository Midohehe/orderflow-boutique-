import { optimizeLandingImageUrl } from "@/lib/landingImageUrl";

type LandingImageProps = Omit<
  React.ImgHTMLAttributes<HTMLImageElement>,
  "src" | "srcSet" | "sizes" | "loading" | "decoding"
> & {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** LCP hero — eager load + fetchPriority high */
  priority?: boolean;
};

export function LandingImage({
  src,
  alt,
  width,
  height,
  priority = false,
  ...rest
}: LandingImageProps) {
  const imgProps = {
    ...rest,
    alt,
    width,
    height,
    loading: (priority ? "eager" : "lazy") as "eager" | "lazy",
    decoding: "async" as const,
    ...(priority ? { fetchPriority: "high" as const } : {}),
  };

  if (!src) return null;

  return <img src={optimizeLandingImageUrl(src, { width, height })} {...imgProps} />;
}
