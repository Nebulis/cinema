import cheerio from "cheerio";
import fetch from "node-fetch";

const extractData = (body: string) => {
  const $ = cheerio.load(body);
  const root = $.root();
  return root
    .find(".card.entity-card.entity-card-list.cf")
    .map(function(this: any) {
      // @ts-ignore
      const thisElement = $(this);
      const image = thisElement
        .find(".thumbnail-img")
        .attr("src");

      const metaTitleLink = thisElement.find(".meta-title-link");
      const linkClass = metaTitleLink.attr("class");
      const firstClass = linkClass ? linkClass.split(" ")[0] : "";
      const decodedLink = firstClass ? Buffer.from(firstClass.replace(/ACr/g, ""), "base64").toString("ascii") : "";

      const link = "http://www.allocine.fr" + decodedLink;
      const title = metaTitleLink.text();
      let year = thisElement
        .find(".meta-body-info")
        .text()
        .trim()
        .split("/")[0]
        .trim()
        .replace(/\s+/g, " ")
        .replace(/\|$/, "")
        .trim();
      const yearMatch = year.match(/\b(19|20)\d{2}\b/);
      year = yearMatch ? yearMatch[0] : year;

      const id = link.match(
        /(\/film\/fichefilm_gen_cfilm|\/series\/ficheserie_gen_cserie)=(.*).html/
      );
      const code = id ? id[2] : "";
      return { title, year, image, link, code };
    })
    .get();
};

export const getMovieFromSearch = (
  title: string
): Promise<
  Array<{ title: string; year: string; image: string; link: string }>
> => {
  return fetch(`http://www.allocine.fr/rechercher/movie/?q=${title}`)
    .then(response => response.text())
    .then(async body => {
      return extractData(body);
    });
};
export const getTvShowFromSearch = (
  title: string
): Promise<
  Array<{ title: string; year: string; image: string; link: string }>
> => {
  return fetch(`http://www.allocine.fr/rechercher/series/?q=${title}`)
    .then(response => response.text())
    .then(async body => {
      return extractData(body);
    });
};

export const getMovie = (id: string) => {
  return fetch(`https://www.allocine.fr/film/fichefilm_gen_cfilm=${id}.html`)
    .then(response => response.text())
    .then(async body => {
      const $ = cheerio.load(body);
      const root = $.root();
      const title = root
        .find(".titlebar-title.titlebar-title-xl")
        .first()
        .text()
        .trim();
      const dateText = root
        .find(".meta-body-info .date")
        .text()
        .trim()
        .replace(/\n/g, "")
        .replace(/\s+/g, " ");
      const yearMatch = dateText.match(/\b(19|20)\d{2}\b/);
      const year = yearMatch ? yearMatch[0] : dateText;
      const synopsis = root
        .find(".content-txt")
        .first()
        .text()
        .trim();

      const image = root
        .find(".thumbnail-img")
        .attr("src");

      const genres = root
        .find(".meta-body-info .dark-grey-link")
        .map(function(this: any) {
          return $(this).text().trim();
        })
        .get();
      // year, image, link
      return {
        code: id,
        genres,
        image,
        link: `https://www.allocine.fr/film/fichefilm_gen_cfilm=${id}.html`,
        synopsis,
        title,
        year
      };
    });
};
