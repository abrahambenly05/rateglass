import { useEffect } from "react";
import { useParams, type Params } from "react-router-dom";

import { formatPageTitle } from "../../lib/pageTitle";

/** A fixed title, or one built from the route's URL parameters. */
export type TitleSource = string | ((params: Params) => string);

/** Sets the browser tab title for the current route. It renders nothing. */
export function PageTitle({ title }: { title?: TitleSource }) {
  const params = useParams();
  const text = typeof title === "function" ? title(params) : title;

  useEffect(() => {
    document.title = formatPageTitle(text);
  }, [text]);

  return null;
}
