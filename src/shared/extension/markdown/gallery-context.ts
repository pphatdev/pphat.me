import { createContext, useContext } from 'react';

/**
 * True while rendering inside a markdown gallery. Images use it to drop
 * their standalone frame (hairline border, max height) because the gallery
 * figure already provides one.
 */
export const InGalleryContext = createContext(false);

export const useInGallery = () => useContext(InGalleryContext);
