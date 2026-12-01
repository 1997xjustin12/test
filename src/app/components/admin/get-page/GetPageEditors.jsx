"use client";

import HomePageList from "@/app/components/admin/home-page/HomePageList";
import SectionEditor from "@/app/components/admin/home-page/SectionEditor";
import { GET_SECTION_TYPES } from "@/app/lib/get-page/sections";

/**
 * The homepage's section list and section editor, pointed at the Get page:
 * its registry, its API and its admin path. Kept on the client side so the
 * registry is imported here rather than sent from the server as a prop.
 */

const GET = {
  types: GET_SECTION_TYPES,
  api: "/api/get-page",
  responseKey: "getPage",
  basePath: "/admin/get-page",
  previewHref: "/get",
};

const SAVED = "Saved. The Get page shows the change on its next load.";

export function GetPageSectionList({ initial }) {
  return (
    <HomePageList
      initial={initial}
      {...GET}
      copy={{
        switchTitle: "Show the Get page",
        switchHelp:
          "While this is off, /get and get.<your domain> answer “not found”. Build the page, then switch it on. It is never indexed either way.",
        on: "On — the page is live",
        off: "Off — the page is hidden",
        saved: SAVED,
        preview: "View the Get page",
      }}
    />
  );
}

export function GetSectionEditor(props) {
  return <SectionEditor {...props} {...GET} previewLabel="View the Get page" savedMessage={SAVED} />;
}
