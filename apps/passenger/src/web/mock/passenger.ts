/**
 * Passenger mock seam. The web-first passenger UI still talks to the existing
 * `V2Api` view-model (`src/v2/api.ts`) and the local `v2Reducer`.
 *
 * Future integration: a live `V2Api` implementation already exists in
 * `LiveDesignV2.tsx`. Swap mock offers, quotes, and trip state there rather
 * than from these screens.
 */
export { demoOffers, initialV2State, visibleOffers } from '../../v2/flow';
