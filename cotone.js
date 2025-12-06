/*
 * This source code is under the Unlicense
 */
const Cont = () => {
    const undef = void 0;
    const $ = v => (console.log(v), v);
    const error = (msg, val) => { throw new Error(msg + (val ? ": " + val : "")); };

    const contsymbol = Symbol("continuation style");
    const iscontstyle = f => f[contsymbol];
    const contstyle = f => (f[contsymbol] = true, f);
    const tocontstyle = f => iscontstyle(f) ? f : unit(f);
    const isthunk = f => !iscontstyle(f) && typeof f === "function" && f.length === 0;
    const getFromThunk = f => tocontstyle(isthunk(f) ? f() : f);

    const unit = a => contstyle(k => k(a));
    const bind = (m, n) => {
        if(!iscontstyle(m)) {
            error("error: not continuation style", m);
        } else {
            return contstyle(k => [m, v => [n(v), k]]);
        }
    };
    const cif = (cond, ifclause, elseclause) => contstyle(
        k => [tocontstyle(cond), v => v ? [tocontstyle(ifclause), k] : [tocontstyle(elseclause), k]]);
    const callcc = f => {
        const g = tocontstyle(k => tocontstyle(f(k)));

        return contstyle(k => [capply(g, unit(a => bind(tocontstyle(a), a => contstyle(_ => k(a))))), k]);
    };
    const capplyReflect = (f, me, args) => {
        const inner = (args, vals) => {
            return args.length > 0
                   ? bind(args.at(0), v => inner(args.slice(1), vals.concat([v])))
                   : bind(f, g => Reflect.apply(g, me, vals));
        };

        if(!iscontstyle(f)) {
            error("error: not continuation style", f);
        } else if(!(iscontstyle(f) && args.every(iscontstyle))) {
            error("error: not continuation style");
        } else {
            return inner(args, []);
        }
    };
    const capply = (f, ...args) => capplyReflect(f, null, args);
    const clambda = f => (...args) => capply(tocontstyle(f), ...args.map(tocontstyle));
    const cmake = f => clambda((...args) => k => k(f(...args)));
    const cfrom = f => {
        const inner = vars => {
            return {
                from: f => inner(vars.concat([getFromThunk(f)])),
                select: f => capply(tocontstyle((...args) => tocontstyle(f(...args))), ...vars)
            };
        };

        return inner([getFromThunk(f)]);
    };
    const cf = f => iscontstyle(f) ? f : typeof f === "function" ? clambda(f) : unit(f);

    const trampoline = (init, k) => {
        let stack = [init];
        let cont = v => [null, k(v)];

        while(stack.length > 0) {
            let [f, c] = stack.pop()(cont);

            cont = c;
            if(f) {
                stack.push(f);
            }
        }
        return cont;
    };

    return {
        run: trampoline,
        unit: unit,
        return: unit,
        bind: bind,
        callcc: callcc,
        if: cif,
        apply: capply,
        make: cmake,
        from: cfrom,
        f: cf,
        eqv: cmake((a, b) => a === b),
        add: cmake((a, b) => a + b),
        subtract: cmake((a, b) => a - b),
        multiply: cmake((a, b) => a * b),
        divide: cmake((a, b) => a / b),
        remainder: cmake((a, b) => a % b)
    };
};

