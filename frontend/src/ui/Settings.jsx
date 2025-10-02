
import React from "react";
import { useForm } from "react-hook-form";

export function Settings({ open, setOpen, values, onSave }) {
  const { register, handleSubmit, reset } = useForm({ defaultValues: values });
  React.useEffect(() => { reset(values); }, [values]);
  function submit(v) { onSave(v); setOpen(false); }
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpen(false)}>
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4"
           onClick={(e) => e.stopPropagation()}>
        <div className="font-semibold mb-2">Settings</div>
        <form onSubmit={handleSubmit(submit)} className="space-y-3">
          <div>
            <label className="block text-sm mb-1">API Base URL</label>
            <input {...register("apiBase")} className="w-full rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"/>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm mb-1">Provider</label>
              <select {...register("provider")} className="w-full rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-3 py-2 text-sm">
                <option value="mock">Mock (no key)</option>
                <option value="openai">OpenAI</option>
                <option value="deepseek">DeepSeek</option>
              </select>
            </div>
            <div>
              <label className="block text-sm mb-1">Model</label>
              <input {...register("model")} placeholder="gpt-4o-mini / deepseek-chat" className="w-full rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"/>
            </div>
          </div>
          <div>
            <label className="block text-sm mb-1">System Prompt</label>
            <textarea rows={4} {...register("system")} className="w-full rounded-lg border border-neutral-300 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-3 py-2 text-sm"/>
          </div>
          <div className="flex items-center justify-between">
            <div className="text-xs text-neutral-500">Frontend uses dev API key for demo only.</div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm border border-neutral-300 dark:border-neutral-800">Cancel</button>
              <button type="submit" className="rounded-lg px-3 py-2 text-sm bg-blue-600 text-white hover:bg-blue-700">Save</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
