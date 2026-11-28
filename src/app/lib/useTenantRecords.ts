import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where, type DocumentData, type QueryDocumentSnapshot } from "firebase/firestore";
import { db } from "./firebase";

export type RecordState<T> = { data: T[]; loading: boolean; error: string };

export function useTenantRecords<T>(
  name: string,
  tenantId: string | undefined,
  parse: (document: QueryDocumentSnapshot<DocumentData>) => T,
  field?: string,
  value?: string,
): RecordState<T> {
  const key = JSON.stringify([name, tenantId, field, value]);
  const [state, setState] = useState<RecordState<T> & { key: string }>({ key, data: [], loading: true, error: "" });
  useEffect(() => {
    if (!db || !tenantId || (field && !value)) {
      setState({ key, data: [], loading: false, error: `${name} is unavailable. Check your Firebase and institution configuration.` });
      return;
    }
    setState({ key, data: [], loading: true, error: "" });
    const records = collection(db, name);
    const recordsQuery = field
      ? query(records, where("tenantId", "==", tenantId), where(field, "==", value))
      : query(records, where("tenantId", "==", tenantId));
    return onSnapshot(recordsQuery, (snapshot) => {
      setState({ key, data: snapshot.docs.map(parse), loading: false, error: "" });
    }, (error) => {
      setState({ key, data: [], loading: false, error: `Unable to load ${name}: ${error.message}` });
    });
  }, [name, tenantId, field, value, parse, key]);
  return state.key === key ? state : { data: [], loading: true, error: "" };
}
