export const SPEED = 22;        // metres per second
export const LANE_X = -2.5;     // left-hand lane, UK style
export const LOOP = 336;        // length of the repeating stretch of world
export const BEHIND = 24;       // how far past the car things go before jumping ahead

// Fast mode is on by default. Add ?quality=high to the address for everything.
export const FAST = !location.search.includes('quality=high');
