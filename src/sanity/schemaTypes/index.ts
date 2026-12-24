import type { SchemaTypeDefinition } from "sanity";

import { category } from "./documents/category";
import { infoPage } from "./documents/infoPage";
import { inquirePage } from "./documents/inquirePage";
import { project } from "./documents/project";
import { siteSettings } from "./documents/siteSettings";
import { credit } from "./objects/credit";
import { filmClip } from "./objects/filmClip";
import { richText } from "./objects/richText";
import { seo } from "./objects/seo";
import { socialLink } from "./objects/socialLink";

export const schemaTypes: SchemaTypeDefinition[] = [
  // Documents
  project,
  category,
  siteSettings,
  infoPage,
  inquirePage,
  // Objects
  richText,
  credit,
  filmClip,
  socialLink,
  seo,
];
