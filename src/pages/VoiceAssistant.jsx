import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api from "../api/axios";
import strings from "../i18n/strings";
import ConversationBubble from "../components/ConversationBubble";
import useSpeechRecognition from "../hooks/useSpeechRecognition";
import useSpeechSynthesis from "../hooks/useSpeechSynthesis";

const GREETING = {
  en: "Hello, welcome to Gramaswara Panchayat Helpdesk. Which service do you need today?",
  ml: "ഹലോ, ഗ്രാമസ്വര പഞ്ചായത്ത് ഹെൽപ്‌ഡെസ്കിലേക്ക് സ്വാഗതം. ഇന്ന് നിങ്ങൾക്ക് ഏത് സേവനമാണ് വേണ്ടത്?",
};
const NOT_UNDERSTOOD = {
  en: "Sorry, I couldn't understand that. Please choose a service from the list below, or try describing it again.",
  ml: "ക്ഷമിക്കണം, എനിക്ക് മനസ്സിലായില്ല. ദയവായി താഴെയുള്ള പട്ടികയിൽ നിന്ന് ഒരു സേവനം തിരഞ്ഞെടുക്കുക.",
};
const GOODBYE = {
  en: "Thank you for calling Gramaswara. Have a good day!",
  ml: "ഗ്രാമസ്വരയിൽ വിളിച്ചതിന് നന്ദി. നല്ലൊരു ദിവസം ആശംസിക്കുന്നു!",
};
// Spoken once at the very start of every call, before we know which
// language the caller wants -- said once in English, once in Malayalam,
// so either speaker understands it.
const LANGUAGE_PROMPT_EN =
  "Would you like to continue this call in English or Malayalam? Please say English, or say Malayalam.";
const LANGUAGE_PROMPT_ML =
  "ഈ കോൾ ഇംഗ്ലീഷിലോ മലയാളത്തിലോ തുടരണോ? ദയവായി ഇംഗ്ലീഷ് അല്ലെങ്കിൽ മലയാളം എന്ന് പറയുക.";
const LANGUAGE_CONFIRMED = {
  en: "Okay, continuing in English.",
  ml: "ശരി, മലയാളത്തിൽ തുടരാം.",
};
const LANGUAGE_NOT_UNDERSTOOD = {
  en: "I couldn't catch that, so we'll continue in the current language. You can change it anytime from the language button above.",
  ml: "എനിക്ക് മനസ്സിലായില്ല, അതിനാൽ നിലവിലെ ഭാഷയിൽ തുടരാം. മുകളിലെ ഭാഷാ ബട്ടൺ ഉപയോഗിച്ച് എപ്പോൾ വേണമെങ്കിലും മാറ്റാം.",
};

function loadRazorpayCheckout() {
  if (window.Razorpay) return Promise.resolve();

  return new Promise((resolve, reject) => {
    let script = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    const handleLoad = () => {
      if (window.Razorpay) {
        if (script) script.dataset.loaded = "true";
        resolve();
      } else {
        script?.remove();
        reject(new Error("Razorpay Checkout could not be loaded."));
      }
    };
    const handleError = () => {
      script?.remove();
      reject(new Error("Could not load Razorpay Checkout."));
    };

    if (!script) {
      script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
    } else if (script.dataset.loaded === "true") {
      handleLoad();
      return;
    }

    script.addEventListener("load", handleLoad, { once: true });
    script.addEventListener("error", handleError, { once: true });
    if (!script.isConnected) document.body.appendChild(script);
  });
}

function formatServiceFee(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

export default function VoiceAssistant({ lang, setLang }) {
  const t = strings[lang];
  const [searchParams] = useSearchParams();
  const preselectedKey = searchParams.get("service");

  const [services, setServices] = useState([]);
  const [callState, setCallState] = useState("idle"); // idle | active | listening | ended
  const [messages, setMessages] = useState([]);
  const [textValue, setTextValue] = useState("");
  const [currentService, setCurrentService] = useState(null);
  const [applicationResult, setApplicationResult] = useState(null);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [pendingPayment, setPendingPayment] = useState(null);
  const [showServiceChoices, setShowServiceChoices] = useState(false);
  const [collectedAnswers, setCollectedAnswers] = useState({});
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [voiceEngine, setVoiceEngine] = useState("auto"); // auto | browser | cloud | off
  const [speechRate, setSpeechRate] = useState(0.95);

  // The language actually being used for THIS call's conversation. Starts
  // out matching the page's navbar language, but the caller can change it
  // by voice (or the Advanced Options dropdown) at the start of each call.
  // A ref is kept alongside the state so the async conversation flow below
  // always reads the up-to-date value, even mid-await, instead of a stale
  // value captured when the call started.
  const [convLang, setConvLangState] = useState(lang);
  const convLangRef = useRef(lang);
  const setConvLang = (l) => {
    convLangRef.current = l;
    setConvLangState(l);
  };

  useEffect(() => {
    // Keep the default in sync with the navbar language, but only between
    // calls -- don't yank the language out from under an active call.
    if (callState === "idle") setConvLang(lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const voiceLang = convLang === "ml" ? "ml-IN" : "en-IN";
  const {
    transcript,
    listening,
    supported: sttSupported,
    error: speechRecognitionError,
    startListening,
    stopListening,
  } = useSpeechRecognition(voiceLang);
  const {
    speak,
    speaking,
    cancel,
    supported: ttsSupported,
    hasMalayalamVoice,
    usingCloudVoice,
    cloudVoiceFailed,
  } = useSpeechSynthesis(voiceEngine, speechRate);

  const activeRef = useRef(true); // guards against continuing after "End Call"
  const answersRef = useRef({});
  const transcriptRef = useRef([]);
  const pendingResolveRef = useRef(null);
  const conversationEndRef = useRef(null);

  useEffect(() => {
    api.get("/services").then((res) => setServices(res.data));
  }, []);

  useEffect(() => {
    conversationEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      cancel();
      stopListening();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const addMessage = (speaker, text) => {
    const entry = { speaker, text };
    transcriptRef.current.push({ speaker, text, timestamp: new Date().toISOString() });
    setMessages((prev) => [...prev, entry]);
  };

  // Speaks `text` aloud. Uses the current conversation language (read from
  // the ref, so it's always correct even immediately after a language
  // change) unless an explicit `overrideLang` is given -- used only by the
  // opening bilingual language-choice prompt, before a language is picked.
  const say = async (text, overrideLang) => {
    addMessage("ai", text);
    if (!activeRef.current) return;
    const spokenLang = overrideLang || (convLangRef.current === "ml" ? "ml-IN" : "en-IN");
    await speak(text, spokenLang);
  };

  // Waits for the user to answer either by voice or by typing in the text
  // fallback box. Resolves with the captured text.
  const listenForUser = () => {
    setCallState("listening");
    return new Promise((resolve) => {
      pendingResolveRef.current = (text) => {
        pendingResolveRef.current = null;
        setCallState("active");
        resolve(text);
      };

      if (sttSupported) {
        startListening().then((sttText) => {
          const clean = (sttText || "").trim();
          if (clean && pendingResolveRef.current) {
            addMessage("user", clean);
            pendingResolveRef.current(clean);
          }
        });
      }
    });
  };

  const submitTypedAnswer = () => {
    const clean = textValue.trim();
    if (!clean || !pendingResolveRef.current) return;
    addMessage("user", clean);
    setTextValue("");
    stopListening();
    pendingResolveRef.current(clean);
  };

  // Asks the caller (once in English, once in Malayalam) which language
  // they want to continue in, and resolves to "en" or "ml". Falls back to
  // whatever language the call already started in if the answer is
  // unclear or the request fails -- the call always keeps moving.
  const chooseLanguage = async () => {
    await say(LANGUAGE_PROMPT_EN, "en-IN");
    if (!activeRef.current) return convLangRef.current;
    await say(LANGUAGE_PROMPT_ML, "ml-IN");
    if (!activeRef.current) return convLangRef.current;

    const userText = await listenForUser();
    if (!activeRef.current) return convLangRef.current;

    try {
      const res = await api.post("/assistant/detect-language", { text: userText });
      if (res.data?.lang === "en" || res.data?.lang === "ml") {
        return res.data.lang;
      }
    } catch {
      // ignore -- fall through to keep the current language
    }
    await say(LANGUAGE_NOT_UNDERSTOOD[convLangRef.current]);
    return convLangRef.current;
  };

  const serviceName = (service) => (convLangRef.current === "ml" ? service.name_ml : service.name_en);
  const fieldPrompt = (field) => (convLangRef.current === "ml" ? field.prompt_ml : field.prompt_en);
  const fieldLabel = (field) => (convLangRef.current === "ml" ? field.label_ml : field.label_en);

  // ---------------- Conversation flow ----------------

  const startCall = async () => {
    activeRef.current = true;
    setMessages([]);
    setApplicationResult(null);
    setPaymentError("");
    setPendingPayment(null);
    setShowServiceChoices(false);
    answersRef.current = {};
    transcriptRef.current = [];
    setCollectedAnswers({});
    setCurrentService(null);
    setCallState("active");
    setConvLang(lang); // reset the call's language to the page default each time

    const chosen = await chooseLanguage();
    if (!activeRef.current) return;
    setConvLang(chosen);
    if (setLang) setLang(chosen);
    await say(LANGUAGE_CONFIRMED[chosen]);
    if (!activeRef.current) return;

    await say(GREETING[convLangRef.current]);
    if (!activeRef.current) return;

    if (preselectedKey) {
      const service = services.find((s) => s.key === preselectedKey);
      if (service) {
        await beginService(service, true);
        return;
      }
    }
    await runIntentDetection();
  };

  const runIntentDetection = async () => {
    const userText = await listenForUser();
    if (!activeRef.current) return;

    try {
      const res = await api.post("/assistant/detect-intent", { text: userText });
      if (!activeRef.current) return;

      if (res.data.matched) {
        await confirmService(res.data.service);
      } else {
        await say(NOT_UNDERSTOOD[convLangRef.current]);
        setShowServiceChoices(true);
      }
    } catch {
      await say(NOT_UNDERSTOOD[convLangRef.current]);
      setShowServiceChoices(true);
    }
  };

  const confirmService = async (service) => {
    const question =
      convLangRef.current === "ml"
        ? `നിങ്ങൾക്ക് വേണ്ടത് "${service.name_ml}" ആണോ? അതെ അല്ലെങ്കിൽ ഇല്ല എന്ന് പറയുക.`
        : `Did you mean "${service.name_en}"? Please say yes or no.`;
    await say(question);
    if (!activeRef.current) return;

    const userText = await listenForUser();
    if (!activeRef.current) return;

    try {
      const res = await api.post("/assistant/detect-yesno", { text: userText });
      if (res.data.answer === "yes") {
        await beginService(service, false);
      } else {
        await say(NOT_UNDERSTOOD[convLangRef.current]);
        setShowServiceChoices(true);
      }
    } catch {
      setShowServiceChoices(true);
    }
  };

  const beginService = async (service, skipIntro) => {
    setCurrentService(service);
    setShowServiceChoices(false);
    if (!skipIntro) {
      const intro =
        convLangRef.current === "ml"
          ? `ശരി, നമുക്ക് "${service.name_ml}" ആരംഭിക്കാം.`
          : `Great, let's begin your "${service.name_en}" request.`;
      await say(intro);
      if (!activeRef.current) return;
    } else {
      const intro =
        convLangRef.current === "ml"
          ? `ശരി, "${service.name_ml}" അപേക്ഷ ആരംഭിക്കാം.`
          : `Okay, let's start your "${service.name_en}" application.`;
      await say(intro);
      if (!activeRef.current) return;
    }

    if (service.infoOnly) {
      await say(convLangRef.current === "ml" ? service.infoAnswer_ml : service.infoAnswer_en);
      if (!activeRef.current) return;
      const askCallback =
        convLangRef.current === "ml"
          ? "ഒരു ഉദ്യോഗസ്ഥൻ നിങ്ങളെ തിരികെ വിളിക്കണോ? അതെ അല്ലെങ്കിൽ ഇല്ല."
          : "Would you like an officer to call you back with more details? Say yes or no.";
      await say(askCallback);
      if (!activeRef.current) return;
      const answer = await listenForUser();
      const res = await api.post("/assistant/detect-yesno", { text: answer });
      if (res.data.answer === "yes") {
        await collectFields(service, 0);
      } else {
        await endCallGracefully();
      }
      return;
    }

    await collectFields(service, 0);
  };

  const collectFields = async (service, index) => {
    if (!activeRef.current) return;

    if (index >= service.fields.length) {
      await reviewAndSubmit(service);
      return;
    }

    const field = service.fields[index];
    await say(fieldPrompt(field));
    if (!activeRef.current) return;

    let answer = await listenForUser();
    if (!activeRef.current) return;

    // Every spoken answer is run through the AI spelling-assist (Gemini)
    // before being recorded, and read back for a spoken confirmation --
    // not just fields flagged confirmSpelling -- so the caller always
    // gets a chance to correct a mis-heard number, name, or place.
    let spokenBack = answer;
    try {
      const correction = await api.post("/assistant/correct-spelling", {
        text: answer,
        lang: convLangRef.current,
        fieldLabel: fieldLabel(field),
      });
      if (correction.data?.corrected) {
        spokenBack = correction.data.corrected;
        if (correction.data.changed) {
          addMessage(
            "system",
            `${strings[convLangRef.current].spellingAssistNote} "${answer}" → "${spokenBack}"`
          );
        }
      }
    } catch {
      // AI correction is best-effort; fall back to the raw transcript.
      spokenBack = answer;
    }

    const confirmQ =
      convLangRef.current === "ml"
        ? `നിങ്ങൾ പറഞ്ഞത് "${spokenBack}" എന്നാണ്. ഇത് ശരിയാണോ?`
        : `I heard "${spokenBack}". Is that correct? Say yes or no.`;
    await say(confirmQ);
    if (!activeRef.current) return;
    const confirmAnswer = await listenForUser();
    if (!activeRef.current) return;
    const res = await api.post("/assistant/detect-yesno", { text: confirmAnswer });
    if (res.data.answer !== "yes") {
      // ask the same field again
      await collectFields(service, index);
      return;
    }
    answer = spokenBack;

    answersRef.current[field.key] = answer;
    setCollectedAnswers({ ...answersRef.current });
    await collectFields(service, index + 1);
  };

  const reviewAndSubmit = async (service) => {
    const summary =
      convLangRef.current === "ml"
        ? "എല്ലാ വിവരങ്ങളും ലഭിച്ചു. താഴെ കാണുന്ന വിശദാംശങ്ങൾ പരിശോധിച്ച് സ്ഥിരീകരിക്കുക."
        : "I've got all the details. Please review the summary below and confirm submission.";
    await say(summary);
    if (!activeRef.current) return;

    if (service.isFreeService) {
      await say(
        convLangRef.current === "ml"
          ? "ഈ സേവനം സൗജന്യമാണ്. പേയ്മെന്റ് ആവശ്യമില്ല."
          : "This service is free. No payment is required."
      );
    } else if (typeof service.feeTotal !== "number" || !Number.isFinite(service.feeTotal) || service.feeTotal < 1) {
      await say(
        convLangRef.current === "ml"
          ? "ഈ സേവനത്തിന് ഉദ്യോഗസ്ഥൻ കുറഞ്ഞത് ഒരു രൂപയുടെ ആകെ ഫീസ് ക്രമീകരിച്ചിട്ടില്ല. ദയവായി പഞ്ചായത്ത് ഓഫീസുമായി ബന്ധപ്പെടുക."
          : "The officer has not configured a total fee of at least ₹1 for this service. Please contact the Panchayat office."
      );
      await endCallGracefully();
      return;
    } else {
      const fee = formatServiceFee(service.feeTotal);
      await say(
        convLangRef.current === "ml"
          ? `ഉദ്യോഗസ്ഥൻ ക്രമീകരിച്ച സേവനത്തിന്റെ ആകെ ഫീസ് ${fee} ആണ്. അപേക്ഷ സമർപ്പിക്കുന്നതിന് മുമ്പ് സുരക്ഷിത പേയ്മെന്റ് പൂർത്തിയാക്കണം.`
          : `The officer-configured total fee is ${fee}. Secure payment is required before your application can be submitted.`
      );
    }

    if (!activeRef.current) return;
    const confirmQ =
      convLangRef.current === "ml"
        ? "അപേക്ഷ സമർപ്പിക്കട്ടെ? അതെ അല്ലെങ്കിൽ ഇല്ല."
        : "Shall I submit this application? Say yes or no.";
    await say(confirmQ);
    const answer = await listenForUser();
    const res = await api.post("/assistant/detect-yesno", { text: answer });

    if (res.data.answer === "yes") {
      await submitApplication(service);
    } else {
      await say(
        convLangRef.current === "ml" ? "ശരി, അപേക്ഷ റദ്ദാക്കി." : "Okay, the application was not submitted."
      );
      await endCallGracefully();
    }
  };

  const submitApplication = async (service, retryState = null) => {
    if (paymentBusy) return;

    const payload = retryState?.payload || {
      serviceKey: service.key,
      answers: answersRef.current,
      callerPhone: answersRef.current.phone_number || "",
      language: convLangRef.current,
      transcript: transcriptRef.current,
    };
    let order = retryState?.order || null;

    setPaymentBusy(true);
    setPaymentError("");
    try {
      let submittedApplication;
      if (service.isFreeService) {
        const res = await api.post("/applications", payload);
        submittedApplication = res.data;
      } else if (retryState?.paymentResponse) {
        const res = await api.post("/payments/verify", retryState.paymentResponse);
        submittedApplication = res.data;
      } else {
        await loadRazorpayCheckout();
        if (!order) {
          const orderResponse = await api.post("/payments/orders", payload);
          order = orderResponse.data;
        }
        setPendingPayment({ service, payload, order });

        submittedApplication = await new Promise((resolve, reject) => {
          let verificationStarted = false;
          const checkout = new window.Razorpay({
            key: order.keyId,
            amount: order.amount,
            currency: order.currency,
            name: "Gramaswara",
            description: convLangRef.current === "ml" ? order.serviceName_ml : order.serviceName_en,
            order_id: order.orderId,
            prefill: {
              contact: payload.callerPhone || "",
            },
            notes: { serviceKey: service.key },
            theme: { color: "#14532D" },
            handler: async (paymentResponse) => {
              verificationStarted = true;
              try {
                const verified = await api.post("/payments/verify", paymentResponse);
                resolve(verified.data);
              } catch (verificationError) {
                reject({ paymentResponse, verificationError, order });
              }
            },
            modal: {
              ondismiss: () => {
                if (!verificationStarted) reject(new Error("Payment checkout was closed."));
              },
            },
          });
          checkout.on("payment.failed", (paymentFailure) => {
            reject(new Error(paymentFailure.error?.description || "Razorpay payment failed."));
          });
          checkout.open();
        });
      }

      setApplicationResult(submittedApplication);
      setPendingPayment(null);

      const confirmMsg =
        convLangRef.current === "ml"
          ? `നിങ്ങളുടെ അപേക്ഷ ${service.isFreeService ? "സമർപ്പിച്ചു" : "പേയ്മെന്റ് സ്ഥിരീകരിച്ച് സമർപ്പിച്ചു"}. അപേക്ഷ ഐഡി ${submittedApplication.applicationId} ആണ്.`
          : `Your ${service.isFreeService ? "free " : "paid "}application has been submitted. Your application ID is ${submittedApplication.applicationId}.`;
      await say(confirmMsg);
      setCallState("ended");
    } catch (submissionError) {
      const verificationError = submissionError?.verificationError;
      const error = verificationError || submissionError;
      const message =
        error?.response?.data?.message ||
        error?.message ||
        (service.isFreeService
          ? convLangRef.current === "ml"
            ? "അപേക്ഷ സമർപ്പിക്കാൻ കഴിഞ്ഞില്ല. വീണ്ടും ശ്രമിക്കുക."
            : "The application could not be submitted. Please try again."
          : convLangRef.current === "ml"
            ? "പേയ്മെന്റ് പൂർത്തിയായില്ല. വീണ്ടും ശ്രമിക്കുക."
            : "Payment could not be completed. Please try again.");
      setPaymentError(message);
      setPendingPayment({
        service,
        payload,
        ...(order ? { order } : {}),
        ...(submissionError?.paymentResponse ? { paymentResponse: submissionError.paymentResponse } : {}),
      });
      await say(
        service.isFreeService
          ? convLangRef.current === "ml"
            ? "അപേക്ഷ സമർപ്പിച്ചിട്ടില്ല. താഴെയുള്ള ബട്ടൺ ഉപയോഗിച്ച് വീണ്ടും ശ്രമിക്കുക."
            : "Your application has not been submitted. Use the button below to retry."
          : convLangRef.current === "ml"
            ? "പേയ്മെന്റ് പൂർത്തിയായിട്ടില്ല, അതിനാൽ അപേക്ഷ സമർപ്പിച്ചിട്ടില്ല. താഴെയുള്ള ബട്ടൺ ഉപയോഗിച്ച് വീണ്ടും ശ്രമിക്കുക."
            : "Payment is not confirmed, so your application has not been submitted. Use the button below to retry."
      );
      setCallState("ended");
    } finally {
      setPaymentBusy(false);
    }
  };

  const retryPayment = () => {
    if (pendingPayment) submitApplication(pendingPayment.service, pendingPayment);
  };

  const endCallGracefully = async () => {
    await say(GOODBYE[convLangRef.current]);
    setCallState("ended");
  };

  const endCall = () => {
    activeRef.current = false;
    cancel();
    stopListening();
    if (pendingResolveRef.current) pendingResolveRef.current("");
    setCallState("ended");
  };

  const orbState = () => {
    if (speaking) return "orb active speaking";
    if (callState === "listening" || listening) return "orb active";
    return "orb";
  };

  const statusLabel = () => {
    if (speaking) return t.speaking;
    if (callState === "listening" || listening) return t.listening;
    if (callState === "active") return "...";
    return "";
  };

  return (
    <section className={`section container ${lang === "ml" ? "ml-text" : ""}`}>
      <div className="notice">{t.speechDisclaimer}</div>

      <div style={{ marginBottom: 12 }}>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setShowAdvanced((v) => !v)}
        >
          ⚙️ {t.advancedOptions} {showAdvanced ? "▲" : "▼"}
        </button>
        {showAdvanced && (
          <div
            style={{
              marginTop: 10,
              padding: 16,
              border: "1px solid var(--color-border)",
              borderRadius: 12,
              display: "grid",
              gap: 14,
            }}
          >
            <label style={{ display: "grid", gap: 6, fontSize: "0.85rem" }}>
              <span>{t.spokenLanguageLabel}</span>
              <select
                className="select"
                value={convLang}
                onChange={(e) => {
                  const l = e.target.value;
                  setConvLang(l);
                  if (setLang) setLang(l);
                }}
              >
                <option value="en">English</option>
                <option value="ml">മലയാളം (Malayalam)</option>
              </select>
              <span style={{ color: "var(--color-ink-soft)", fontSize: "0.78rem" }}>
                {t.spokenLanguageHint}
              </span>
            </label>

            <label style={{ display: "grid", gap: 6, fontSize: "0.85rem" }}>
              <span>{t.voiceEngineLabel}</span>
              <select
                className="select"
                value={voiceEngine}
                onChange={(e) => setVoiceEngine(e.target.value)}
              >
                <option value="auto">{t.engineAuto}</option>
                <option value="browser">{t.engineBrowser}</option>
                <option value="cloud">{t.engineCloud}</option>
                <option value="off">{t.engineOff}</option>
              </select>
              <span style={{ color: "var(--color-ink-soft)", fontSize: "0.78rem" }}>
                {voiceEngine === "auto" && t.engineAutoHint}
                {voiceEngine === "browser" && t.engineBrowserHint}
                {voiceEngine === "cloud" && t.engineCloudHint}
                {voiceEngine === "off" && t.engineOffHint}
              </span>
            </label>

            <label style={{ display: "grid", gap: 6, fontSize: "0.85rem" }}>
              <span>
                {t.speechRateLabel}: {speechRate.toFixed(2)}x
              </span>
              <input
                type="range"
                min="0.6"
                max="1.3"
                step="0.05"
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
              />
            </label>
          </div>
        )}
      </div>

      <div className="assistant-shell">
        <div className="call-panel">
          <div className={orbState()}>🎙️</div>
          <div className="call-status">
            {statusLabel()}
            {usingCloudVoice && <span style={{ marginLeft: 6 }}>☁️</span>}
          </div>

          {callState === "idle" && (
            <button className="btn btn-primary" onClick={startCall} style={{ width: "100%" }}>
              📞 {t.startCall}
            </button>
          )}
          {paymentBusy && (
            <p className="assistant-payment-status" role="status">
              {currentService?.isFreeService
                ? convLang === "ml" ? "അപേക്ഷ സമർപ്പിക്കുന്നു…" : "Submitting application…"
                : convLang === "ml" ? "പേയ്മെന്റ് സുരക്ഷിതമായി പരിശോധിക്കുന്നു…" : "Processing secure payment…"}
            </p>
          )}
          {paymentError && <p className="assistant-payment-error" role="alert">{paymentError}</p>}
          {pendingPayment && !paymentBusy && (
            <button className="btn btn-outline assistant-payment-retry" onClick={retryPayment}>
              {pendingPayment.service.isFreeService
                ? convLang === "ml" ? "അപേക്ഷ വീണ്ടും സമർപ്പിക്കുക" : "Retry submission"
                : convLang === "ml" ? "പേയ്മെന്റ് വീണ്ടും ശ്രമിക്കുക" : "Retry payment"}
            </button>
          )}

          {(callState === "active" || callState === "listening") && !paymentBusy && (
            <button className="btn btn-danger" onClick={endCall} style={{ width: "100%" }}>
              {t.endCall}
            </button>
          )}
          {callState === "ended" && (
            <button className="btn btn-outline" onClick={startCall} style={{ width: "100%" }}>
              {t.newCall}
            </button>
          )}

          {!sttSupported && (
            <p style={{ fontSize: "0.78rem", color: "var(--color-ink-soft)", marginTop: 14 }}>
              {t.voiceNotSupported}
            </p>
          )}
          {convLang === "ml" && voiceEngine !== "off" && !hasMalayalamVoice && !cloudVoiceFailed && (
            <p role="status" style={{ fontSize: "0.78rem", color: "var(--color-ink-soft)", marginTop: 14 }}>
              {t.malayalamCloudVoiceNote}
            </p>
          )}
          {cloudVoiceFailed && (
            <p role="status" style={{ fontSize: "0.78rem", color: "var(--color-ink-soft)", marginTop: 14 }}>
              {t.malayalamVoiceUnavailable}
            </p>
          )}
          {speechRecognitionError && (
            <p role="status" style={{ fontSize: "0.78rem", color: "var(--color-danger)", marginTop: 14 }}>
              {speechRecognitionError === "language-not-supported"
                ? t.malayalamRecognitionUnavailable
                : t.voiceInputError}
            </p>
          )}

          {applicationResult && (
            <div
              style={{
                marginTop: 20,
                padding: 14,
                background: "var(--color-primary-soft)",
                borderRadius: 12,
                textAlign: "left",
              }}
            >
              <p style={{ margin: "0 0 4px", fontSize: "0.75rem", color: "var(--color-primary-dark)" }}>
                {t.yourApplicationId}
              </p>
              <p style={{ margin: 0, fontWeight: 700, fontSize: "1.05rem", color: "var(--color-primary-dark)" }}>
                {applicationResult.applicationId}
              </p>
            </div>
          )}
        </div>

        <div>
          <div className="conversation">
            {messages.length === 0 && callState === "idle" && (
              <p style={{ color: "var(--color-ink-soft)", textAlign: "center", margin: "auto" }}>
                {lang === "ml" ? "കോൾ തുടങ്ങാൻ ബട്ടൺ അമർത്തുക." : "Press Start Call to begin."}
              </p>
            )}
            {messages.map((m, i) => (
              <ConversationBubble key={i} speaker={m.speaker} text={m.text} lang={convLang} />
            ))}

            {showServiceChoices && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                {services.map((s) => (
                  <button
                    key={s.key}
                    className="btn btn-outline btn-sm"
                    onClick={() => beginService(s, true)}
                  >
                    {serviceName(s)}
                  </button>
                ))}
              </div>
            )}

            <div ref={conversationEndRef} />
          </div>

          {(callState === "active" || callState === "listening") && !paymentBusy && (
            <div className="text-fallback">
              <input
                type="text"
                placeholder={t.typeInstead}
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitTypedAnswer()}
              />
              <button className="btn btn-primary btn-sm" onClick={submitTypedAnswer}>
                {t.send}
              </button>
            </div>
          )}

          {currentService && callState !== "idle" && Object.keys(collectedAnswers).length > 0 && (
            <ul className="field-list">
              {Object.entries(collectedAnswers).map(([key, value]) => {
                const field = currentService.fields.find((f) => f.key === key);
                return (
                  <li key={key}>
                    <span>{field ? fieldLabel(field) : key}</span>
                    <span>{value}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
