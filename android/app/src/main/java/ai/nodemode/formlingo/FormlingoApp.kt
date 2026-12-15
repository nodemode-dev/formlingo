package ai.nodemode.formlingo

import android.app.Application

class FormlingoApp : Application() {
    val engine: Engine by lazy { Engine(this) }
}
