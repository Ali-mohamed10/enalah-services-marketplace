import { useEffect, useRef, useState, useCallback } from "react";

/**
 * Custom hook to manage auto-scrolling in chat
 * Automatically scrolls to bottom when new messages arrive
 * Stops auto-scroll when user manually scrolls up
 *
 * @param {Array} messages - Array of messages
 * @param {Object} options - Configuration options
 * @returns {Object} - { messagesEndRef, messagesContainerRef, scrollToBottom, handleScroll, onMediaLoad }
 */
export const useAutoScroll = (messages, options = {}) => {
  const {
    threshold = 80, // Distance from bottom to consider "at bottom"
    scrollDelay = 100, // Delay before scrolling to allow rendering
  } = options;

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const [isUserScrolling, setIsUserScrolling] = useState(false);
  const [isFirstLoad, setIsFirstLoad] = useState(true);
  const lastMessageCountRef = useRef(0);
  const scrollTimeoutRef = useRef(null);
  const mediaLoadCountRef = useRef(0);

  /**
   * Scroll to the bottom of the messages
   * @param {string} behavior - "auto" | "smooth" | "instant"
   */
  const scrollToBottom = useCallback(
    (behavior = "smooth") => {
      if (!messagesEndRef.current || !messagesContainerRef.current) return;

      // Clear any pending scroll
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }

      const scrollBehavior = behavior === "instant" ? "auto" : behavior;

      try {
        // Direct assignment is often more reliable than scrollIntoView for initial load
        if (scrollBehavior === "auto") {
          messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
        } else {
          messagesEndRef.current.scrollIntoView({
            behavior: scrollBehavior,
            block: "end",
            inline: "nearest",
          });
        }
      } catch {
        messagesContainerRef.current.scrollTop = messagesContainerRef.current.scrollHeight;
      }
    },
    []
  );

  /**
   * Check if user is near the bottom of the scroll
   */
  const isNearBottom = useCallback(() => {
    if (!messagesContainerRef.current) return true;

    const { scrollTop, scrollHeight, clientHeight } =
      messagesContainerRef.current;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;

    return distanceFromBottom <= threshold;
  }, [threshold]);

  /**
   * Handle scroll event to detect manual scrolling
   */
  const handleScroll = useCallback(() => {
    // Don't mark as user scrolling during first load
    if (isFirstLoad) return;

    if (isNearBottom()) {
      setIsUserScrolling(false);
    } else {
      setIsUserScrolling(true);
    }
  }, [isNearBottom, isFirstLoad]);

  /**
   * Handle media (image/video) load events
   * Scroll to bottom when media finishes loading
   */
  const onMediaLoad = useCallback(() => {
    mediaLoadCountRef.current += 1;

    // Only scroll if user is not manually scrolling
    if (!isUserScrolling || isFirstLoad) {
      scrollTimeoutRef.current = setTimeout(() => {
        scrollToBottom(isFirstLoad ? "instant" : "smooth");
      }, 50);
    }
  }, [isUserScrolling, isFirstLoad, scrollToBottom]);

  /**
   * Auto-scroll when new messages arrive
   */
  useEffect(() => {
    if (messages.length === 0) return;

    if (isFirstLoad) {
      // Force multiple attempts for the first load to ensure we are at bottom
      // after all initial messages are rendered.
      const attempts = [50, 150, 400, 800, 1500];
      attempts.forEach((delay) => {
        setTimeout(() => scrollToBottom("instant"), delay);
      });
      setIsFirstLoad(false);
    } else {
      const newMessagesAdded = messages.length > lastMessageCountRef.current;

      // Automatically scroll if user is already at the bottom 
      // OR if user just sent a message (newMessagesAdded)
      if (!isUserScrolling || newMessagesAdded) {
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current);
        }

        scrollTimeoutRef.current = setTimeout(() => {
          scrollToBottom("smooth");
        }, scrollDelay);
      }
    }

    lastMessageCountRef.current = messages.length;

    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, [messages, isUserScrolling, isFirstLoad, scrollDelay, scrollToBottom]);

  /**
   * Force scroll to bottom (e.g., when user sends a message manually)
   */
  const forceScrollToBottom = useCallback(() => {
    setIsUserScrolling(false);
    scrollToBottom("smooth");
  }, [scrollToBottom]);

  return {
    messagesEndRef,
    messagesContainerRef,
    scrollToBottom: forceScrollToBottom,
    isUserScrolling,
    handleScroll,
    onMediaLoad,
  };
};
