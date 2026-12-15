"use client";

/**
 * A <select> that submits its form as soon as it changes. The form is a plain
 * GET form rendered on the server, so without JavaScript the toolbar's Apply
 * button does the same job.
 */
export default function SubmitOnChange(props) {
  return <select {...props} onChange={(event) => event.currentTarget.form?.requestSubmit()} />;
}
