import { EnvelopeIcon } from "@sanity/icons/Envelope";
import { defineField, defineType } from "sanity";

export const inquirePage = defineType({
  name: "inquirePage",
  title: "Inquire page",
  type: "document",
  icon: EnvelopeIcon,
  fields: [
    defineField({
      name: "image",
      title: "Image",
      type: "image",
      description:
        "The still on the right of the page, full height. Inquiries go to the email in Site settings.",
      options: { hotspot: true },
      fields: [
        defineField({
          name: "alt",
          title: "Alt text",
          type: "string",
          description: "Describe the image for people using a screen reader.",
        }),
      ],
    }),
    defineField({
      name: "seo",
      title: "SEO",
      type: "seo",
    }),
  ],
  preview: {
    prepare: () => ({ title: "Inquire page" }),
  },
});
