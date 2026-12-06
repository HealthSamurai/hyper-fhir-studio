export default {
    type: "string",
    env: "FHIR_STUDIO_TX_SERVER",
    default: "https://tx.health-samurai.io/fhir",
    title: "Terminology server",
    description: "FHIR base url of the terminology server (Termbox) used for $expand, $lookup, $validate-code and $subsumes. Local dev: http://localhost:3000/fhir.",
};
