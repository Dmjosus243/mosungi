// Ce que le livreur partage avec les autres sites agentiques. Les tarifs sont publics,
// donc tous les sites peuvent les lire.
import { FARES_ACTION } from "../fares.js";

export const registerActions = (actions) => actions.register({...FARES_ACTION, availability: "bridge", callerOrigins: ["*"]});
