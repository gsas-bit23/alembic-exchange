// Shared easing curves for motion/react animations (redesign Req R3).

/** Fast-out, long settle (expo-like). Used for entrances and reveals. */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Spring used for hover lifts on cards and buttons. */
export const HOVER_SPRING = { type: 'spring', stiffness: 420, damping: 28 } as const;
