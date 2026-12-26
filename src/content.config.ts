import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';

const strengths = defineCollection({
  loader: file('./src/data/strengths.json'),
  schema: z.object({
    order: z.number(),
    title: z.string(),
    body:  z.string(),
  }),
});

const awards = defineCollection({
  loader: file('./src/data/awards.json'),
  schema: z.object({
    order:    z.number(),
    year:     z.string(),
    title:    z.string(),
    issuer:   z.string(),
    detail:   z.string().optional(),
  }),
});

const testimonials = defineCollection({
  loader: file('./src/data/testimonials.json'),
  schema: z.object({
    order:    z.number(),
    excerpt:  z.string(),
    quote:    z.string(),
    // A second verbatim passage, shown beside the engagement it describes.
    story:    z.string().optional(),
    name:     z.string(),
    title:    z.string(),
    context:  z.string(),
    // The part of the 3D model that shows the work we did together.
    view:     z.string().optional(),
  }).refine(
    // Excerpts are shown in quotation marks, so every fragment between ellipses
    // must appear verbatim in the full recommendation.
    t => [t.excerpt, t.story ?? ''].join('…').split('…').map(s => s.trim()).filter(Boolean).every(s => t.quote.includes(s)),
    { message: 'excerpt and story must be verbatim fragments of quote' },
  ),
});

const services = defineCollection({
  loader: file('./src/data/services.json'),
  schema: z.object({
    order:       z.number(),
    name:        z.string(),
    icon:        z.string(),
    description: z.string(),
    tags:        z.array(z.string()),
  }),
});

const clients = defineCollection({
  loader: file('./src/data/clients.json'),
  schema: z.object({
    order:  z.number(),
    years:  z.string(),
    name:   z.string(),
    sector: z.string(),
    work:   z.string(),
    // The view of the 3D model that shows this engagement. Its id is then also an anchor on the home page.
    view:   z.string().optional(),
    // For an engagement without a stop on the home page: the view on its picture in the work history.
    picture: z.string().optional(),
    link:   z.object({ label: z.string(), href: z.string().url() }).optional(),
  }),
});

const ways = defineCollection({
  loader: file('./src/data/ways.json'),
  schema: z.object({
    order:    z.number(),
    title:    z.string(),
    time:     z.string(),
    body:     z.string(),
    services: z.array(z.string()),
    example:  z.string(),
    when:     z.string(),
    view:     z.string(),
  }),
});

export const collections = { strengths, awards, testimonials, services, clients, ways };
