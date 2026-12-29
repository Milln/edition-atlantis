import { getCollection } from 'astro:content';
import { getPublicationThumb } from '../utils/images';

export async function GET() {
    const publications = await getCollection('publications');
    const authors = await getCollection('authors');

    const authorMap = new Map(authors.map((a) => [a.id, a.data.name]));

    // Lean search index containing only the fields searched & displayed in Search.astro
    const searchIndex = publications.map((publication) => {
        const authorId = typeof publication.data.author === 'object' ? publication.data.author.id : publication.data.author;
        const authorName = authorMap.get(authorId) || authorId;

        const coAuthorNames = Array.isArray(publication.data.coAuthors)
            ? publication.data.coAuthors.map((ca) => {
                  const caId = typeof ca === 'object' ? ca.id : ca;
                  return authorMap.get(caId) || caId;
              })
            : [];
        const fullAuthor = [authorName, ...coAuthorNames].filter(Boolean).join(', ');

        const pubLanguages = Array.isArray(publication.data.language)
            ? publication.data.language
            : [publication.data.language];

        return {
            title: publication.data.title,
            isbn10: publication.data.isbn10 || '',
            isbn13: publication.data.isbn13 || '',
            author: fullAuthor,
            slug: publication.id,
            lang: pubLanguages.join(' / '),
            year: publication.data.publicationDate ? publication.data.publicationDate.getFullYear() : 'unknown',
            cover: getPublicationThumb(publication.data.cover),
        };
    });

    return new Response(JSON.stringify(searchIndex), {
        status: 200,
        headers: {
            'Content-Type': 'application/json',
        },
    });
}
