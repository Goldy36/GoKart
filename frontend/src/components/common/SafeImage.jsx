import { useEffect, useState } from "react";
import fallbackImage from "../../assets/food-placeholder.svg";

const SafeImage = ({ src, alt, className, fallbackSrc = fallbackImage, ...props }) => {
  const validSrc = typeof src === "string" ? src.trim() : "";
  const [imgSrc, setImgSrc] = useState(validSrc || fallbackSrc);

  useEffect(() => {
    setImgSrc(validSrc || fallbackSrc);
  }, [validSrc, fallbackSrc]);

  const onError = () => {
    if (imgSrc !== fallbackSrc) setImgSrc(fallbackSrc);
  };

  return <img src={imgSrc} alt={alt || "Food"} className={className} onError={onError} {...props} />;
};

export default SafeImage;
